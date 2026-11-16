/**
 * client_health_service.js - Normalização dos lançamentos do controle "Saúde dos Clientes".
 * Versão 1.0.0
 *
 * RESPONSABILIDADE ÚNICA: garantir que os dois valores mensais cheguem ao banco
 * num formato único, sem nunca transformar "em branco" em zero.
 *
 *   ""            -> fica em branco (ainda não lancei)
 *   "6500"        -> "6500.00"
 *   "6500,00"     -> "6500.00"
 *   "6.500,00"    -> "6500.00"
 *   "0"           -> "0.00"   (não faturou — diferente de em branco)
 *
 * Formato canônico: ponto decimal, duas casas, sem separador de milhar.
 * Valor inválido é recusado, nunca silenciosamente zerado.
 *
 * NOTA DE ARQUITETURA JSVM (PocketBase v0.36): funções e constantes declaradas
 * no topo do arquivo NÃO são visíveis dentro dos callbacks. Tudo inline.
 */

onRecordCreate((e) => {
  const keys = ['client_revenue', 'our_revenue']

  for (let i = 0; i < keys.length; i++) {
    const key = keys[i]
    const raw = e.record.getString(key)
    if (raw === '') continue

    let s = raw.replace(/\s/g, '').replace(/R\$/gi, '')
    const hasComma = s.indexOf(',') >= 0
    const hasDot = s.indexOf('.') >= 0
    if (hasComma && hasDot) {
      s = s.replace(/\./g, '').replace(',', '.')
    } else if (hasComma) {
      s = s.replace(',', '.')
    } else if (hasDot && /^\d{1,3}(\.\d{3})+$/.test(s)) {
      s = s.replace(/\./g, '')
    }

    if (!/^\d+(\.\d{1,2})?$/.test(s)) {
      const detail = {}
      detail[key] =
        'Valor inválido. Use apenas número com até duas casas decimais. Campo em branco significa "ainda não lancei".'
      throw new BadRequestError('Valor mensal inválido.', detail)
    }

    const parts = s.split('.')
    let cents = parts.length > 1 ? parts[1] : ''
    while (cents.length < 2) cents = cents + '0'
    if (cents.length > 2) cents = cents.slice(0, 2)
    e.record.set(key, parts[0] + '.' + cents)
  }

  return e.next()
}, 'crm_client_months')

onRecordUpdate((e) => {
  const keys = ['client_revenue', 'our_revenue']

  for (let i = 0; i < keys.length; i++) {
    const key = keys[i]
    const raw = e.record.getString(key)
    if (raw === '') continue

    let s = raw.replace(/\s/g, '').replace(/R\$/gi, '')
    const hasComma = s.indexOf(',') >= 0
    const hasDot = s.indexOf('.') >= 0
    if (hasComma && hasDot) {
      s = s.replace(/\./g, '').replace(',', '.')
    } else if (hasComma) {
      s = s.replace(',', '.')
    } else if (hasDot && /^\d{1,3}(\.\d{3})+$/.test(s)) {
      s = s.replace(/\./g, '')
    }

    if (!/^\d+(\.\d{1,2})?$/.test(s)) {
      const detail = {}
      detail[key] =
        'Valor inválido. Use apenas número com até duas casas decimais. Campo em branco significa "ainda não lancei".'
      throw new BadRequestError('Valor mensal inválido.', detail)
    }

    const parts = s.split('.')
    let cents = parts.length > 1 ? parts[1] : ''
    while (cents.length < 2) cents = cents + '0'
    if (cents.length > 2) cents = cents.slice(0, 2)
    e.record.set(key, parts[0] + '.' + cents)
  }

  return e.next()
}, 'crm_client_months')

console.log('[client_health_service v1.0.0] Normalização dos lançamentos mensais carregada.')
