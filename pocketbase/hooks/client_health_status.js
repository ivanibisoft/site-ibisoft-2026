/**
 * client_health_status.js - Endpoint de conferência do controle "Saúde dos Clientes".
 * Versão 1.0.0
 *
 * Mesmo padrão do /backend/v1/ibisoft/crm/status: rota de leitura para conferir,
 * sem abrir o painel, se a base importada está íntegra.
 *
 * Responde: quantas contas-cliente existem, quantos lançamentos mensais, a soma da
 * nossa receita no período, quantos meses estão com faturamento do cliente zerado
 * (parou de usar) e quantos estão em branco (não lançado). Não expõe nome de
 * cliente nem valor por cliente: só agregados.
 */
routerAdd('GET', '/backend/v1/ibisoft/client-health/status', (e) => {
  const accounts = $app.findRecordsByFilter('crm_accounts', "lifecycle = 'cliente'", '', 2000, 0)

  const months = $app.findRecordsByFilter('crm_client_months', "id != ''", '', 5000, 0)

  let ourTotal = 0
  let zeroClientMonths = 0
  let blankClientMonths = 0
  let blankOurRevenue = 0
  let first = ''
  let last = ''

  for (let i = 0; i < months.length; i++) {
    const rec = months[i]
    const month = rec.getString('month')
    const client = rec.getString('client_revenue')
    const our = rec.getString('our_revenue')

    if (our !== '') ourTotal += parseFloat(our)
    else blankOurRevenue++

    if (client === '') blankClientMonths++
    else if (parseFloat(client) === 0) zeroClientMonths++

    if (month !== '') {
      if (first === '' || month < first) first = month
      if (last === '' || month > last) last = month
    }
  }

  return e.json(200, {
    service: 'ibisoft-client-health',
    version: '1.0.0',
    client_accounts: accounts.length,
    month_entries: months.length,
    our_revenue_total: Number(ourTotal.toFixed(2)),
    months_without_our_revenue: blankOurRevenue,
    months_with_blank_client_revenue: blankClientMonths,
    months_with_zero_client_revenue: zeroClientMonths,
    first_month: first,
    last_month: last,
    timestamp: new Date().toISOString(),
  })
})
