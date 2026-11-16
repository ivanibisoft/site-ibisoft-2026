/**
 * client-health.ts — Motor de cálculo do controle "Saúde dos Clientes" (ibisoft)
 *
 * REGRAS INVIOLÁVEIS
 * 1. Dois números distintos por cliente e por mês, nunca misturados:
 *      clientRevenue = faturamento do CLIENTE dentro do nosso sistema (indica uso)
 *      ourRevenue    = quanto a IBISOFT cobrou dele no mês (nossa receita)
 * 2. null = "ainda não lancei" (em branco). 0 = "não faturou".
 *    Branco nunca vira zero, e mês não lançado não conta como mês sem faturar.
 * 3. Mês de referência = último mês da base, nunca o mês corrente.
 * 4. % = nosso faturamento / faturamento do cliente. Benchmark ERP PME: 0,5% a 2,0%.
 *
 * Funções puras: nenhuma dependência de React, PocketBase ou browser.
 */

export const BENCHMARK_MIN = 0.005
export const BENCHMARK_MAX = 0.02

export type HealthStatus =
  | 'a_lancar'
  | 'parou_de_usar'
  | 'uso_em_queda'
  | 'atrasou'
  | 'queda_forte'
  | 'abaixo_do_normal'
  | 'crescendo'
  | 'estavel'

export interface MonthInput {
  /** YYYY-MM */
  month: string
  /** faturamento do cliente no mês; null = não lançado */
  clientRevenue: number | null
  /** nossa receita no mês; null = não lançado */
  ourRevenue: number | null
}

export interface MonthCell extends MonthInput {
  label: string
}

export interface HealthResult {
  /** 12 meses da janela, do mais antigo para o mais recente */
  window: MonthCell[]
  referenceMonth: string
  /** meses com algum lançamento dentro da janela */
  launches: number
  /** meses da janela sem faturamento do cliente registrado */
  pendingMonths: number
  /** meses lançados como 0 no faturamento do cliente */
  zeroMonths: number
  /** zeros consecutivos terminando no mês de referência */
  trailingZeros: number
  /** média do faturamento nos meses lançados com faturamento > 0 */
  avgClientRevenue: number | null
  /** média dos meses anteriores ao último lançado (base da variação) */
  avgBeforeLast: number | null
  /** último mês lançado com faturamento do cliente > 0 */
  lastPositive: MonthCell | null
  /** último mês da janela que possui lançamento (qualquer) */
  lastLaunched: MonthCell | null
  /** variação do último mês lançado vs. média (fração: -0.32 = -32%) */
  variationPct: number | null
  /** o cliente tem lançamento no mês de referência? (false = linha incompleta) */
  referenceMonthLaunched: boolean
  /** % de participação, do mês mais recente com os dois números e faturamento > 0 */
  pct: number | null
  /** mês usado no cálculo do % */
  pctMonth: string | null
  clientRevenuePctMonth: number | null
  ourRevenuePctMonth: number | null
  /** R$ de receita que faltam para chegar a 0,5% no mês usado (0 = já está acima) */
  gapToMin: number | null
  /** R$ de receita no mês usado para chegar a 0,5% */
  ourRevenueAtMin: number | null
  /** R$ de receita no mês usado para chegar a 2,0% (potencial de aumento) */
  ourRevenueAtMax: number | null
  /** R$ de espaço até o teto de 2,0% (0 = já está no teto ou acima) */
  gapToMax: number | null
  status: HealthStatus
}

const MONTHS_PT = [
  'jan',
  'fev',
  'mar',
  'abr',
  'mai',
  'jun',
  'jul',
  'ago',
  'set',
  'out',
  'nov',
  'dez',
]

function pad2(n: number): string {
  return n < 10 ? '0' + n : String(n)
}

/** 'YYYY-MM' válido? */
export function isMonthKey(value: unknown): boolean {
  return typeof value === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(value)
}

/** Soma (ou subtrai) meses de uma chave YYYY-MM. */
export function shiftMonth(month: string, delta: number): string {
  const parts = month.split('-')
  const year = parseInt(parts[0], 10)
  const monthIndex = parseInt(parts[1], 10) - 1
  const total = year * 12 + monthIndex + delta
  const y = Math.floor(total / 12)
  const m = total - y * 12
  return y + '-' + pad2(m + 1)
}

/** Janela de N meses terminando em `endMonth`, do mais antigo para o mais recente. */
export function monthRange(endMonth: string, count = 12): string[] {
  const list: string[] = []
  for (let i = count - 1; i >= 0; i--) list.push(shiftMonth(endMonth, -i))
  return list
}

/** 'nov/25' */
export function monthLabel(month: string): string {
  if (!isMonthKey(month)) return month
  const parts = month.split('-')
  const idx = parseInt(parts[1], 10) - 1
  return MONTHS_PT[idx] + '/' + parts[0].slice(2)
}

export function monthLongLabel(month: string): string {
  if (!isMonthKey(month)) return month
  const parts = month.split('-')
  const idx = parseInt(parts[1], 10) - 1
  return MONTHS_PT[idx] + ' de ' + parts[0]
}

/** Normaliza um número vindo da base: null/'' → null; 0 continua 0. */
export function toNullableNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null
  const n = typeof value === 'number' ? value : Number(value)
  if (!isFinite(n)) return null
  return n
}

/** Mês de referência da base: o maior mês com lançamento. Nunca o mês corrente. */
export function findReferenceMonth(allMonths: MonthInput[]): string | null {
  let max: string | null = null
  for (const m of allMonths) {
    if (!isMonthKey(m.month)) continue
    if (max === null || m.month > max) max = m.month
  }
  return max
}

export interface ComputeOptions {
  /** mês de referência da base (o último mês com lançamento de qualquer cliente) */
  referenceMonth: string
  /** tamanho da janela em meses */
  windowSize?: number
}

/** Rótulo de cada situação na tela. */
export const STATUS_LABELS: Record<HealthStatus, string> = {
  a_lancar: 'A lançar',
  parou_de_usar: 'Parou de usar',
  uso_em_queda: 'Uso em queda',
  atrasou: 'Atrasou',
  queda_forte: 'Queda forte',
  abaixo_do_normal: 'Abaixo do normal',
  crescendo: 'Crescendo',
  estavel: 'Estável',
}

export const STATUS_HINTS: Record<HealthStatus, string> = {
  a_lancar: 'Nenhum lançamento nesta janela e ainda há meses em branco. Lançar antes de concluir.',
  parou_de_usar:
    '3 meses consecutivos com faturamento zero: o sistema não está sendo usado. Risco de saída.',
  uso_em_queda: '2 meses consecutivos com faturamento zero.',
  atrasou: 'O mês de referência está zerado, mas há apenas 1 mês sem faturar.',
  queda_forte: 'Último mês 30% ou mais abaixo da média do próprio cliente.',
  abaixo_do_normal: 'Último mês entre 15% e 30% abaixo da média do próprio cliente.',
  crescendo: 'Último mês 25% ou mais acima da média. Hora de vender mais.',
  estavel: 'Uso dentro da faixa normal do próprio cliente.',
}

export const STATUS_ORDER: HealthStatus[] = [
  'parou_de_usar',
  'uso_em_queda',
  'atrasou',
  'queda_forte',
  'abaixo_do_normal',
  'a_lancar',
  'crescendo',
  'estavel',
]

/**
 * Calcula a saúde de UM cliente.
 * `months` pode conter qualquer mês; só a janela de 12 meses até o mês de
 * referência entra no cálculo.
 */
export function computeClientHealth(months: MonthInput[], opts: ComputeOptions): HealthResult {
  const windowSize = opts.windowSize || 12
  const referenceMonth = opts.referenceMonth
  const keys = monthRange(referenceMonth, windowSize)

  const byMonth: Record<string, MonthInput> = {}
  for (const m of months) {
    if (!isMonthKey(m.month)) continue
    byMonth[m.month] = {
      month: m.month,
      clientRevenue: toNullableNumber(m.clientRevenue),
      ourRevenue: toNullableNumber(m.ourRevenue),
    }
  }

  const win: MonthCell[] = keys.map((k) => {
    const found = byMonth[k]
    return {
      month: k,
      label: monthLabel(k),
      clientRevenue: found ? found.clientRevenue : null,
      ourRevenue: found ? found.ourRevenue : null,
    }
  })

  let launches = 0
  let zeroMonths = 0
  let missingClient = 0
  let positiveSum = 0
  let positiveCount = 0
  let sumBeforeLast = 0
  let countBeforeLast = 0
  let lastPositive: MonthCell | null = null
  let lastLaunched: MonthCell | null = null
  let pct: number | null = null
  let pctMonth: string | null = null
  let clientRevenuePctMonth: number | null = null
  let ourRevenuePctMonth: number | null = null

  for (const cell of win) {
    // Um mês está lançado quando existe pelo menos um dos dois números.
    const launched = cell.clientRevenue !== null || cell.ourRevenue !== null
    if (launched) {
      launches++
      lastLaunched = cell
    }
    if (cell.clientRevenue === null) missingClient++
    if (cell.clientRevenue === 0) zeroMonths++
    if (cell.clientRevenue !== null && cell.clientRevenue > 0) {
      positiveSum += cell.clientRevenue
      positiveCount++
      lastPositive = cell
    }
    // % = nosso / cliente, do mês mais recente com os dois números e faturamento > 0
    if (
      cell.clientRevenue !== null &&
      cell.clientRevenue > 0 &&
      cell.ourRevenue !== null &&
      cell.ourRevenue >= 0
    ) {
      pct = cell.ourRevenue / cell.clientRevenue
      pctMonth = cell.month
      clientRevenuePctMonth = cell.clientRevenue
      ourRevenuePctMonth = cell.ourRevenue
    }
  }

  // Média do próprio cliente. Duas leituras, e a diferença importa:
  //  - avgClientRevenue: todos os meses com faturamento > 0 (coluna "média/mês")
  //  - avgBeforeLast: só os meses anteriores ao último lançado (base da variação,
  //    senão o próprio mês em queda puxa a média para baixo e esconde a queda)
  const avgClientRevenue = positiveCount > 0 ? positiveSum / positiveCount : null
  if (lastLaunched) {
    for (const cell of win) {
      if (cell.month >= lastLaunched.month) continue
      if (cell.clientRevenue !== null && cell.clientRevenue > 0) {
        sumBeforeLast += cell.clientRevenue
        countBeforeLast++
      }
    }
  }
  const avgBeforeLast = countBeforeLast > 0 ? sumBeforeLast / countBeforeLast : null

  const pendingMonths = missingClient

  // Zeros consecutivos, do mês de referência para trás.
  // Mês em branco interrompe a contagem: não sabemos se faturou ou não.
  let trailingZeros = 0
  for (let i = win.length - 1; i >= 0; i--) {
    const v = win[i].clientRevenue
    if (v === null) break
    if (v === 0) trailingZeros++
    else break
  }

  let variationPct: number | null = null
  if (lastLaunched && avgBeforeLast && avgBeforeLast > 0 && lastLaunched.clientRevenue !== null) {
    variationPct = (lastLaunched.clientRevenue - avgBeforeLast) / avgBeforeLast
  }

  // ---- Status, na ordem exata pedida ----
  let status: HealthStatus
  const hasClientData = win.some((c) => c.clientRevenue !== null)

  if (!hasClientData && pendingMonths > 0) {
    status = 'a_lancar'
  } else if (trailingZeros >= 3) {
    status = 'parou_de_usar'
  } else if (trailingZeros === 2) {
    status = 'uso_em_queda'
  } else if (trailingZeros === 1) {
    status = 'atrasou'
  } else if (variationPct !== null && variationPct <= -0.3) {
    status = 'queda_forte'
  } else if (variationPct !== null && variationPct <= -0.15) {
    status = 'abaixo_do_normal'
  } else if (variationPct !== null && variationPct >= 0.25) {
    status = 'crescendo'
  } else {
    status = 'estavel'
  }

  let gapToMin: number | null = null
  let ourRevenueAtMin: number | null = null
  let ourRevenueAtMax: number | null = null
  let gapToMax: number | null = null
  if (clientRevenuePctMonth !== null && clientRevenuePctMonth > 0) {
    ourRevenueAtMin = clientRevenuePctMonth * BENCHMARK_MIN
    ourRevenueAtMax = clientRevenuePctMonth * BENCHMARK_MAX
    if (ourRevenuePctMonth !== null) {
      const gap = ourRevenueAtMin - ourRevenuePctMonth
      gapToMin = gap > 0 ? gap : 0
      const room = ourRevenueAtMax - ourRevenuePctMonth
      gapToMax = room > 0 ? room : 0
    }
  }

  const refCell = win[win.length - 1]
  const referenceMonthLaunched = refCell
    ? refCell.clientRevenue !== null || refCell.ourRevenue !== null
    : false

  return {
    window: win,
    referenceMonth,
    launches,
    pendingMonths,
    zeroMonths,
    trailingZeros,
    avgClientRevenue,
    avgBeforeLast,
    lastPositive,
    lastLaunched,
    variationPct,
    referenceMonthLaunched,
    pct,
    pctMonth,
    clientRevenuePctMonth,
    ourRevenuePctMonth,
    gapToMin,
    ourRevenueAtMin,
    ourRevenueAtMax,
    gapToMax,
    status,
  }
}

// ============================================================================
// Importação de planilha / CSV / texto colado
// ============================================================================

export interface ImportRow {
  line: number
  client: string
  cnpj: string
  month: string
  clientRevenue: number | null
  ourRevenue: number | null
  error?: string
}

export interface ParseResult {
  rows: ImportRow[]
  errors: string[]
  delimiter: string
}

/** Converte "1.234,56" / "1234.56" / "R$ 1.234,56" em número. Vazio → null. */
export function parseMoney(raw: string): number | null {
  if (raw === null || raw === undefined) return null
  let s = String(raw).trim()
  if (s === '') return null
  s = s.replace(/r\$/gi, '').replace(/\s/g, '')
  const hasComma = s.indexOf(',') >= 0
  const hasDot = s.indexOf('.') >= 0
  if (hasComma && hasDot) {
    // formato pt-BR: ponto é milhar
    s = s.replace(/\./g, '').replace(',', '.')
  } else if (hasComma) {
    s = s.replace(',', '.')
  } else if (hasDot) {
    // "1.234" com 3 dígitos após o ponto é milhar, não decimal
    const m = s.match(/^-?\d{1,3}(\.\d{3})+$/)
    if (m) s = s.replace(/\./g, '')
  }
  const n = Number(s)
  if (!isFinite(n)) return null
  return n
}

/** '2026-03', '03/2026', '3/2026', 'mar/2026' → '2026-03'. Mês fora de 1-12 → null */
export function parseMonth(raw: string): string | null {
  const s = String(raw || '')
    .trim()
    .toLowerCase()
  if (s === '') return null
  let year = ''
  let monthNumber = 0
  let m = s.match(/^(\d{4})[-/](\d{1,2})$/)
  if (m) {
    year = m[1]
    monthNumber = parseInt(m[2], 10)
  } else {
    m = s.match(/^(\d{1,2})[-/](\d{4})$/)
    if (m) {
      year = m[2]
      monthNumber = parseInt(m[1], 10)
    } else {
      m = s.match(/^(\d{1,2})[-/](\d{2})$/)
      if (m) {
        year = '20' + m[2]
        monthNumber = parseInt(m[1], 10)
      } else {
        m = s.match(/^([a-zç]{3})[a-zç]*[-/](\d{2,4})$/)
        if (m) {
          const idx = MONTHS_PT.indexOf(m[1].slice(0, 3).replace('ç', 'c'))
          if (idx < 0) return null
          year = m[2].length === 2 ? '20' + m[2] : m[2]
          monthNumber = idx + 1
        } else {
          return null
        }
      }
    }
  }
  if (!(monthNumber >= 1 && monthNumber <= 12)) return null
  return year + '-' + pad2(monthNumber)
}

function splitLine(line: string, delimiter: string): string[] {
  // CSV simples com aspas: "a;b";x
  const out: string[] = []
  let cur = ''
  let quoted = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') {
      if (quoted && line[i + 1] === '"') {
        cur += '"'
        i++
      } else {
        quoted = !quoted
      }
    } else if (ch === delimiter && !quoted) {
      out.push(cur)
      cur = ''
    } else {
      cur += ch
    }
  }
  out.push(cur)
  return out
}

function detectDelimiter(text: string): string {
  const firstLine = text.split(/\r?\n/).find((l) => l.trim() !== '') || ''
  const candidates = [';', '\t', ',']
  let best = ';'
  let bestCount = -1
  for (const c of candidates) {
    const count = firstLine.split(c).length - 1
    if (count > bestCount) {
      best = c
      bestCount = count
    }
  }
  return best
}

/**
 * Colunas esperadas, nesta ordem:
 *   cliente ; cnpj (opcional) ; mes ; faturamento do cliente ; nossa receita
 * Cabeçalho é opcional e ignorado quando detectado.
 */
export function parseClientCsv(text: string): ParseResult {
  const errors: string[] = []
  const rows: ImportRow[] = []
  const lines = String(text || '').split(/\r?\n/)
  const delimiter = detectDelimiter(text)

  let startIndex = 0
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].trim() !== '') {
      startIndex = i
      break
    }
  }

  const firstCells = splitLine(lines[startIndex] || '', delimiter).map((c) =>
    c.trim().toLowerCase(),
  )
  const looksLikeHeader =
    firstCells.length > 0 &&
    (firstCells[0].indexOf('client') >= 0 ||
      firstCells[0].indexOf('nome') >= 0 ||
      firstCells.some((c) => c.indexOf('mes') >= 0 || c.indexOf('mês') >= 0))
  const begin = looksLikeHeader ? startIndex + 1 : startIndex

  for (let i = begin; i < lines.length; i++) {
    const raw = lines[i]
    if (raw.trim() === '') continue
    const cells = splitLine(raw, delimiter).map((c) => c.trim())
    const lineNumber = i + 1

    if (cells.length < 4) {
      errors.push(
        'Linha ' +
          lineNumber +
          ': precisa de ao menos 4 colunas (cliente, mês, faturamento, receita).',
      )
      continue
    }

    const client = cells[0]
    const maybeCnpj = cells[1]
    let cnpj = ''
    let monthCell = ''
    let clientCell = ''
    let ourCell = ''

    const looksCnpj = /^[\d./-]{11,20}$/.test(maybeCnpj.replace(/\s/g, ''))
    if (looksCnpj || maybeCnpj === '') {
      cnpj = maybeCnpj
      monthCell = cells[2] || ''
      clientCell = cells[3] === undefined ? '' : cells[3]
      ourCell = cells[4] === undefined ? '' : cells[4]
    } else {
      // planilha sem coluna de CNPJ
      monthCell = cells[1] || ''
      clientCell = cells[2] === undefined ? '' : cells[2]
      ourCell = cells[3] === undefined ? '' : cells[3]
    }

    if (client === '') {
      errors.push('Linha ' + lineNumber + ': cliente em branco.')
      continue
    }

    const month = parseMonth(monthCell)
    if (!month) {
      errors.push(
        'Linha ' + lineNumber + ': mês inválido ("' + monthCell + '"). Use AAAA-MM ou MM/AAAA.',
      )
      continue
    }

    rows.push({
      line: lineNumber,
      client,
      cnpj,
      month,
      clientRevenue: parseMoney(clientCell),
      ourRevenue: parseMoney(ourCell),
    })
  }

  if (rows.length === 0 && errors.length === 0) {
    errors.push('Nenhuma linha de dados encontrada.')
  }

  return { rows, errors, delimiter }
}

/** Texto do modelo para o usuário copiar. */
export function importTemplate(): string {
  return [
    'cliente;cnpj;mes;faturamento_cliente;nossa_receita',
    'Cliente Exemplo Ltda;12.345.678/0001-90;2026-01;850000,00;6500,00',
    'Cliente Exemplo Ltda;12.345.678/0001-90;2026-02;0;6500,00',
    'Outro Cliente SA;;2026-02;;4800,00',
  ].join('\n')
}

// ============================================================================
// Formatação
// ============================================================================

export function formatBRL(value: number | null | undefined): string {
  if (value === null || value === undefined || !isFinite(value)) return '—'
  const rounded = Math.round(value * 100) / 100
  const negative = rounded < 0
  const abs = Math.abs(rounded)
  const intPart = Math.floor(abs)
  const cents = Math.round((abs - intPart) * 100)
  const withDots = String(intPart).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  const centsStr = cents < 10 ? '0' + cents : String(cents)
  return (negative ? '-' : '') + 'R$ ' + withDots + ',' + centsStr
}

/** Versão curta para caber em coluna: 12,4 mil / 1,2 mi */
export function formatCompactBRL(value: number | null | undefined): string {
  if (value === null || value === undefined || !isFinite(value)) return '—'
  const abs = Math.abs(value)
  if (abs >= 1000000) return (value / 1000000).toFixed(1).replace('.', ',') + ' mi'
  if (abs >= 1000) return (value / 1000).toFixed(1).replace('.', ',') + ' mil'
  return String(Math.round(value))
}

export function formatPct(fraction: number | null | undefined, digits = 2): string {
  if (fraction === null || fraction === undefined || !isFinite(fraction)) return '—'
  return (fraction * 100).toFixed(digits).replace('.', ',') + '%'
}

export function formatVariation(fraction: number | null | undefined): string {
  if (fraction === null || fraction === undefined || !isFinite(fraction)) return '—'
  const v = fraction * 100
  const sign = v > 0 ? '+' : ''
  return sign + v.toFixed(1).replace('.', ',') + '%'
}

/** Faixa de cor para o badge de status. */
export function statusTone(status: HealthStatus): 'danger' | 'warn' | 'neutral' | 'good' {
  if (status === 'parou_de_usar' || status === 'queda_forte') return 'danger'
  if (status === 'uso_em_queda' || status === 'atrasou' || status === 'abaixo_do_normal')
    return 'warn'
  if (status === 'crescendo') return 'good'
  return 'neutral'
}
