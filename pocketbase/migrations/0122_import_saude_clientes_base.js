/**
 * Importa a base oficial de clientes ativos do controle "Saúde dos Clientes".
 *
 * Fonte: base conferida pela Erika e confirmada pelo Ivan em 16/11/2026 —
 * 20 clientes ativos de ERP, 12 meses (nov/25 a out/26), nossa receita total
 * R$ 348.019,85. Esta migração não inventa nada: grava exatamente o que estava
 * na base. O total é conferido no fim e a migração FALHA se não fechar.
 *
 * Formato de cada mês, em ordem a partir de 2025-11 ("xN" = repete N meses):
 *   '-VALOR'        nossa receita, faturamento do cliente EM BRANCO (nunca lançado)
 *   '-VALOR|-VALOR' os dois números
 *   '0|'            faturamento do cliente ZERO (parou de usar)
 *   '-'             mês inteiro em branco (não lançado)
 * Em branco NUNCA vira zero: é o que separa "não faturei" de "não lancei".
 *
 * DUAS CONTAS PARARAM DE USAR e por isso têm faturamento zerado em vez de branco:
 *   COMPENSADOS BRASIL BC — vendeu a empresa (a partir de 2026-03)
 *   IMPULSE FARM          — migrou de sistema (a partir de 2026-01)
 * ICARO CORRETORA 06/2026 fica em BRANCO de propósito: falha de cobrança, não perda.
 */
migrate(
  (app) => {
    const accounts = app.findCollectionByNameOrId('crm_accounts')
    const monthsCol = app.findCollectionByNameOrId('crm_client_months')

    const MARKER = 'Importado da base de clientes ativos (confirmada por Ivan em 16/11/2026)'

    const DATA = [
      ['Adriane - Adrical', '-325.85x9 -340.33x3', ''],
      ['ARGAFACIL DO BRASIL', '-3457.84x2 -2257.84 -2358.12x9', ''],
      [
        'ARGIA',
        '-1477.53 -2777.53 -1477.53 -2992.71 -4900.58 -2618.76 -1789.59 -1875.01 -2815.03 -3712.53 -2312.53x2',
        '',
      ],
      ['Atuação Solutions', '-275.41x5 -286.82x7', ''],
      ['Bleymed', '-1021.44x6 -1286.30 -1506.30 -1946.30x2 -2166.30 -1286.30', ''],
      ['Cal Gulin - Grupo', '-747.64x12', ''],
      ['Cal Sereia - Grupo', '-1297.53x2 -1352.86x8 -2876.43 -2100.00', ''],
      ['Cevi Escovas', '-611.23x2 -637.30x10', ''],
      [
        'COMPENSADOS BRASIL BC',
        '-3218.92 -870.00x2 -1247.00 0|x8',
        'Vendeu a empresa. Parou de usar a partir de mar/2026 (base de saúde dos clientes, 16/11/2026).',
      ],
      ['Engecal', '-1642.45x5 -1710.49x7', ''],
      ['Hidral Química', '-2059.89x5 -2312.23 -3967.23 -2312.23x5', ''],
      ['HP Bombas', '-1617.76 -1367.76x9 -1425.53x2', ''],
      ['ICARO CORRETORA', '-6369.00x4 -10000.00x2 -9440.00 - -7596.67x3 -9280.00', ''],
      [
        'IMPULSE FARM',
        '-1106.81x2 0|x10',
        'Migrou para outro sistema. Parou de usar a partir de jan/2026 (base de saúde dos clientes, 16/11/2026).',
      ],
      ['Montreal', '-1849.77 -1599.77 -1717.99x5 -2317.99 -2117.99 -1867.99x2 -950.00', ''],
      ['MRH Gestão', '-805.96x7 -844.04x5', ''],
      ['PROGENETICA', '-583.07x6 -608.68x6', ''],
      ['ROTTANI MADEIRAS', '-970.89x5 -1011.11x7', ''],
      ['SEXING', '-631.35x9 -659.40x3', ''],
      ['Wilplast', '-630.26x4 -1133.26 -711.57x3 -1419.90 -836.57x3', ''],
    ]

    // Janela da base: nov/25 a out/26.
    const WINDOW = []
    let y = 2025
    let m = 11
    for (let i = 0; i < 12; i++) {
      WINDOW.push(y + '-' + (m < 10 ? '0' + m : m))
      m++
      if (m === 13) {
        m = 1
        y++
      }
    }

    let createdAccounts = 0
    let createdMonths = 0
    let total = 0

    for (let i = 0; i < DATA.length; i++) {
      const name = DATA[i][0]
      const spec = DATA[i][1]
      const note = DATA[i][2]

      // Expande "VALORxN" na sequência de meses da janela.
      const vals = []
      const toks = spec.split(' ')
      for (let t = 0; t < toks.length; t++) {
        const tok = toks[t]
        const at = tok.indexOf('x')
        if (at > 0) {
          const value = tok.slice(0, at)
          const times = parseInt(tok.slice(at + 1), 10)
          for (let k = 0; k < times; k++) vals.push(value)
        } else {
          vals.push(tok)
        }
      }
      if (vals.length !== WINDOW.length) {
        throw new Error(
          'Base inconsistente em ' +
            name +
            ': ' +
            vals.length +
            ' meses, esperado ' +
            WINDOW.length,
        )
      }

      let account = null
      try {
        account = app.findFirstRecordByData('crm_accounts', 'name', name)
      } catch (_) {
        account = null
      }

      if (!account) {
        account = new Record(accounts)
        account.set('name', name)
        account.set('cnpj', '')
        account.set('lifecycle', 'cliente')
        account.set('source', 'base_atual')
        account.set('source_detail', MARKER)
        if (note !== '') account.set('notes', note)
        app.save(account)
        createdAccounts++
      }

      for (let j = 0; j < WINDOW.length; j++) {
        const token = vals[j]
        const month = WINDOW[j]

        const bar = token.indexOf('|')
        let clientRaw = ''
        let ourRaw = ''
        if (bar >= 0) {
          clientRaw = token.slice(0, bar)
          ourRaw = token.slice(bar + 1)
        } else if (token.charAt(0) === '-') {
          ourRaw = token.slice(1)
        } else {
          clientRaw = token
        }
        if (clientRaw === '' && ourRaw === '') continue

        let existing = null
        try {
          existing = app.findFirstRecordByFilter(
            'crm_client_months',
            'account = {:acc} && month = {:m}',
            { acc: account.id, m: month },
          )
        } catch (_) {
          existing = null
        }
        if (existing) continue

        const rec = new Record(monthsCol)
        rec.set('account', account.id)
        rec.set('month', month)
        if (clientRaw !== '') {
          rec.set('client_revenue', clientRaw === '0' ? '0.00' : parseFloat(clientRaw).toFixed(2))
        }
        if (ourRaw !== '') {
          rec.set('our_revenue', parseFloat(ourRaw).toFixed(2))
          total += parseFloat(ourRaw)
        }
        app.save(rec)
        createdMonths++
      }
    }

    // Conferência obrigatória: se o total não fechar, a migração falha e é desfeita.
    const expected = 348019.85
    if (createdAccounts > 0 && Math.abs(total - expected) > 0.005) {
      throw new Error(
        '[migration 0122] total da receita não fecha: R$ ' +
          total.toFixed(2) +
          ' (esperado R$ ' +
          expected.toFixed(2) +
          '). Importação abortada.',
      )
    }

    console.log(
      '[migration 0122] base de saúde dos clientes importada: ' +
        createdAccounts +
        ' conta(s), ' +
        createdMonths +
        ' lançamento(s), nossa receita R$ ' +
        total.toFixed(2),
    )
  },
  (app) => {
    // Reversão: apaga só o que ESTA migração criou.
    const marker = 'Importado da base de clientes ativos (confirmada por Ivan em 16/11/2026)'
    const imported = app.findRecordsByFilter('crm_accounts', 'source_detail = {:m}', '', 500, 0, {
      m: marker,
    })
    for (let i = 0; i < imported.length; i++) {
      const acc = imported[i]
      const recs = app.findRecordsByFilter('crm_client_months', 'account = {:acc}', '', 500, 0, {
        acc: acc.id,
      })
      for (let k = 0; k < recs.length; k++) app.delete(recs[k])
      app.delete(acc)
    }
  },
)
