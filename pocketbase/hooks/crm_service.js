/**
 * crm_service.js - Regras automáticas do CRM comercial ibisoft
 * Versão 1.0.1
 *
 * RESPONSABILIDADES (todas derivadas do Playbook Comercial SisGrowth V1.1):
 * 1. Calcular score_total e score_class da conta a cada gravação (cap. 3.5).
 * 2. Exigir motivo de perda quando a oportunidade entra em 'perdido' (5.3 e Anexo C).
 *
 * NOTA DE ARQUITETURA JSVM (PocketBase v0.36):
 * Model hooks (onRecordCreate/onRecordUpdate) rodam em qualquer $app.save(), inclusive
 * pelo painel administrativo. Cada caminho ou lança erro, ou termina em `return e.next()`.
 */

// ============================================================================
// 1. SCORE DA CONTA — Playbook cap. 3.5
//    0 a 2 em 7 critérios; total 0-14; A = 11-14, B = 7-10, C = 0-6
// ============================================================================
onRecordCreate((e) => {
  const keys = [
    'score_sector',
    'score_impact',
    'score_sponsor',
    'score_information',
    'score_timing',
    'score_feasibility',
    'score_investment',
  ]

  let total = 0
  let answered = 0

  for (let i = 0; i < keys.length; i++) {
    const raw = e.record.get(keys[i])
    if (raw === null || raw === undefined || raw === '') continue
    const n = parseInt(String(raw), 10)
    if (isNaN(n)) continue
    const clamped = n < 0 ? 0 : n > 2 ? 2 : n
    total += clamped
    answered++
  }

  if (answered === 0) {
    e.record.set('score_total', null)
    e.record.set('score_class', '')
  } else {
    e.record.set('score_total', total)
    if (total >= 11) {
      e.record.set('score_class', 'A')
    } else if (total >= 7) {
      e.record.set('score_class', 'B')
    } else {
      e.record.set('score_class', 'C')
    }
  }

  return e.next()
}, 'crm_accounts')

onRecordUpdate((e) => {
  const keys = [
    'score_sector',
    'score_impact',
    'score_sponsor',
    'score_information',
    'score_timing',
    'score_feasibility',
    'score_investment',
  ]

  let total = 0
  let answered = 0

  for (let i = 0; i < keys.length; i++) {
    const raw = e.record.get(keys[i])
    if (raw === null || raw === undefined || raw === '') continue
    const n = parseInt(String(raw), 10)
    if (isNaN(n)) continue
    const clamped = n < 0 ? 0 : n > 2 ? 2 : n
    total += clamped
    answered++
  }

  if (answered === 0) {
    e.record.set('score_total', null)
    e.record.set('score_class', '')
  } else {
    e.record.set('score_total', total)
    if (total >= 11) {
      e.record.set('score_class', 'A')
    } else if (total >= 7) {
      e.record.set('score_class', 'B')
    } else {
      e.record.set('score_class', 'C')
    }
  }

  return e.next()
}, 'crm_accounts')

// ============================================================================
// 2. OPORTUNIDADE PERDIDA EXIGE MOTIVO — Playbook 5.3 item 10 e Anexo C
// ============================================================================
onRecordCreate((e) => {
  const stage = e.record.getString('stage')
  const lossReason = e.record.getString('loss_reason')

  if (stage === 'perdido' && (!lossReason || lossReason === '')) {
    throw new BadRequestError('Oportunidade perdida precisa de motivo de perda.', {
      loss_reason: 'Informe o motivo da perda.',
    })
  }

  return e.next()
}, 'crm_opportunities')

onRecordUpdate((e) => {
  const stage = e.record.getString('stage')
  const lossReason = e.record.getString('loss_reason')

  if (stage === 'perdido' && (!lossReason || lossReason === '')) {
    throw new BadRequestError('Oportunidade perdida precisa de motivo de perda.', {
      loss_reason: 'Informe o motivo da perda.',
    })
  }

  return e.next()
}, 'crm_opportunities')

routerAdd('GET', '/backend/v1/ibisoft/crm/status', (e) => {
  return e.json(200, {
    service: 'ibisoft-crm-service',
    version: '1.0.1',
    rules: ['account-score', 'opportunity-loss-reason'],
    status: 'online',
    timestamp: new Date().toISOString(),
  })
})

console.log('[crm_service v1.0.1] Regras do CRM comercial carregadas.')
