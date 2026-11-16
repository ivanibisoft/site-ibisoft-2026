import pb from '@/lib/pocketbase/client'
import { parseMoney, type MonthInput } from '@/lib/client-health'

export interface ClientAccount {
  id: string
  name: string
  legal_name?: string
  cnpj?: string
  lifecycle: string
  mrr?: number | null
  health?: string
}

export interface MonthRecord {
  id: string
  account: string
  month: string
  client_revenue: string
  our_revenue: string
  notes?: string
  created?: string
  updated?: string
}

/**
 * Formato canônico gravado no banco: ponto decimal, duas casas, sem milhar.
 * Em branco continua em branco — nunca vira "0".
 */
function normalizeMoneyInput(raw: string): string {
  const s = String(raw ?? '').trim()
  if (s === '') return ''
  let cleaned = s.replace(/R\$/gi, '').replace(/\s/g, '')
  const hasComma = cleaned.indexOf(',') >= 0
  const hasDot = cleaned.indexOf('.') >= 0
  if (hasComma && hasDot) cleaned = cleaned.replace(/\./g, '').replace(',', '.')
  else if (hasComma) cleaned = cleaned.replace(',', '.')
  else if (hasDot && /^-?\d{1,3}(\.\d{3})+$/.test(cleaned)) cleaned = cleaned.replace(/\./g, '')
  const n = Number(cleaned)
  if (!isFinite(n)) return ''
  return n.toFixed(2)
}

/** Clientes ativos: contas com situación cliente no CRM. */
export async function listClientAccounts(): Promise<ClientAccount[]> {
  const items = await pb.collection('crm_accounts').getFullList({
    filter: "lifecycle = 'cliente'",
    sort: 'name',
  })
  return items as unknown as ClientAccount[]
}

/** Todas as contas, para a importação casar também com ex-cliente. */
export async function listAllAccounts(): Promise<ClientAccount[]> {
  const items = await pb.collection('crm_accounts').getFullList({ sort: 'name' })
  return items as unknown as ClientAccount[]
}

/** Todos os lançamentos mensais. A base é pequena (clientes x 12 meses). */
export async function listMonthRecords(): Promise<MonthRecord[]> {
  const items = await pb.collection('crm_client_months').getFullList({ batch: 500 })
  return items as unknown as MonthRecord[]
}

/**
 * Converte o registro do banco no formato do motor.
 * Campo vazio = null (não lançado); "0.00" = 0 (não faturou).
 */
export function recordToMonthInput(record: MonthRecord): MonthInput {
  return {
    month: record.month,
    clientRevenue: parseMoney(record.client_revenue),
    ourRevenue: parseMoney(record.our_revenue),
  }
}

/**
 * Grava (ou apaga) o lançamento de um cliente em um mês.
 *
 * REGRA CRÍTICA: campo em branco NÃO grava zero. Se os dois campos estão vazios,
 * o lançamento daquele mês é removido — o mês volta a ser "ainda não lancei" e
 * não conta como mês sem faturar.
 */
export async function saveMonthEntry(params: {
  accountId: string
  month: string
  clientRevenue: string
  ourRevenue: string
  existingId?: string | null
}): Promise<{ action: 'created' | 'updated' | 'deleted' | 'skipped'; id?: string }> {
  const typedClient = String(params.clientRevenue ?? '').trim()
  const typedOur = String(params.ourRevenue ?? '').trim()
  const clientRaw = normalizeMoneyInput(typedClient)
  const ourRaw = normalizeMoneyInput(typedOur)

  // Valor digitado que não é número é recusado: tratar como vazio apagaria o
  // lançamento do mês por causa de um erro de digitação.
  if (typedClient !== '' && clientRaw === '') {
    throw new Error(
      'Faturamento do cliente inválido: "' + typedClient + '". Use número, ex.: 850000,00.',
    )
  }
  if (typedOur !== '' && ourRaw === '') {
    throw new Error('Nossa receita inválida: "' + typedOur + '". Use número, ex.: 6500,00.')
  }

  const bothEmpty = clientRaw === '' && ourRaw === ''

  if (bothEmpty) {
    if (params.existingId) {
      await pb.collection('crm_client_months').delete(params.existingId)
      return { action: 'deleted' }
    }
    return { action: 'skipped' }
  }

  const payload = { client_revenue: clientRaw, our_revenue: ourRaw }

  if (params.existingId) {
    await pb.collection('crm_client_months').update(params.existingId, payload)
    return { action: 'updated', id: params.existingId }
  }

  const created = await pb.collection('crm_client_months').create({
    account: params.accountId,
    month: params.month,
    ...payload,
  })
  return { action: 'created', id: created.id }
}

/** Apaga o lançamento de um mês. */
export async function deleteMonthEntry(id: string): Promise<void> {
  await pb.collection('crm_client_months').delete(id)
}

function digitsOnly(value: string | undefined | null): string {
  return String(value || '').replace(/\D/g, '')
}

export interface ImportOutcome {
  accountsCreated: number
  accountsMatched: number
  monthsCreated: number
  monthsUpdated: number
  monthsSkipped: number
  unmatchedLines: string[]
}

/**
 * Importa a planilha de lançamentos (cliente;cnpj;mês;faturamento;receita).
 *
 * - Conta inexistente é criada como cliente (lifecycle = cliente, origem base_atual).
 * - Casa primeiro por CNPJ, depois por nome exato (sem diferenciar maiúsculas).
 * - Célula em branco NÃO grava zero: não toca no valor já existente.
 */
export async function importMonthRows(
  rows: {
    client: string
    cnpj?: string
    month: string
    clientRevenue: number | null
    ourRevenue: number | null
  }[],
): Promise<ImportOutcome> {
  const outcome: ImportOutcome = {
    accountsCreated: 0,
    accountsMatched: 0,
    monthsCreated: 0,
    monthsUpdated: 0,
    monthsSkipped: 0,
    unmatchedLines: [],
  }

  const accounts = await listAllAccounts()
  const byCnpj: Record<string, ClientAccount> = {}
  const byName: Record<string, ClientAccount> = {}
  for (const a of accounts) {
    const d = digitsOnly(a.cnpj)
    if (d) byCnpj[d] = a
    if (a.name) byName[a.name.trim().toLowerCase()] = a
  }

  const accountCache: Record<string, ClientAccount> = {}
  const monthCache: Record<string, MonthRecord> = {}

  const existingMonths = await listMonthRecords()
  for (const m of existingMonths) {
    monthCache[m.account + '|' + m.month] = m
  }

  for (const row of rows) {
    const nameKey = String(row.client || '')
      .trim()
      .toLowerCase()
    const cnpjKey = digitsOnly(row.cnpj)
    let account = accountCache[nameKey] || (cnpjKey ? byCnpj[cnpjKey] : null) || byName[nameKey]

    if (!account) {
      try {
        const created = await pb.collection('crm_accounts').create({
          name: String(row.client).trim(),
          cnpj: row.cnpj ? String(row.cnpj).trim() : '',
          lifecycle: 'cliente',
          source: 'base_atual',
          source_detail: 'Importado do controle de saúde dos clientes',
        })
        account = created as unknown as ClientAccount
        outcome.accountsCreated++
        if (cnpjKey) byCnpj[cnpjKey] = account
        byName[nameKey] = account
      } catch (err) {
        outcome.unmatchedLines.push(
          String(row.client) + ': ' + String((err as Error).message || err),
        )
        continue
      }
    } else {
      outcome.accountsMatched++
    }
    accountCache[nameKey] = account

    const valuePayload: Record<string, string> = {}
    if (row.clientRevenue !== null) valuePayload.client_revenue = row.clientRevenue.toFixed(2)
    if (row.ourRevenue !== null) valuePayload.our_revenue = row.ourRevenue.toFixed(2)
    if (Object.keys(valuePayload).length === 0) {
      outcome.monthsSkipped++
      continue
    }

    const key = account.id + '|' + row.month
    const existing = monthCache[key]
    if (existing) {
      await pb.collection('crm_client_months').update(existing.id, valuePayload)
      outcome.monthsUpdated++
    } else {
      const created = await pb.collection('crm_client_months').create({
        account: account.id,
        month: row.month,
        ...valuePayload,
      })
      monthCache[key] = created as unknown as MonthRecord
      outcome.monthsCreated++
    }
  }

  return outcome
}
