import { useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import {
  HeartPulse,
  Loader2,
  RefreshCw,
  Save,
  Download,
  Upload,
  AlertTriangle,
  Rocket,
  CircleDashed,
  Info,
  TrendingDown,
  TrendingUp,
  ClipboardPaste,
  CalendarRange,
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  BENCHMARK_MAX,
  BENCHMARK_MIN,
  STATUS_HINTS,
  STATUS_LABELS,
  STATUS_ORDER,
  computeClientHealth,
  findReferenceMonth,
  formatBRL,
  formatCompactBRL,
  formatPct,
  formatVariation,
  importTemplate,
  monthLabel,
  monthLongLabel,
  monthRange,
  parseClientCsv,
  parseMoney,
  shiftMonth,
  statusTone,
  type HealthResult,
  type HealthStatus,
} from '@/lib/client-health'
import {
  listClientAccounts,
  listMonthRecords,
  recordToMonthInput,
  saveMonthEntry,
  importMonthRows,
  type ClientAccount,
} from '@/services/client-health'

interface ClientRow {
  account: ClientAccount
  health: HealthResult
}

const TONE_CLASS: Record<string, string> = {
  danger: 'bg-red-100 text-red-800 border-red-200',
  warn: 'bg-amber-100 text-amber-800 border-amber-200',
  neutral: 'bg-slate-100 text-slate-700 border-slate-200',
  good: 'bg-emerald-100 text-emerald-800 border-emerald-200',
}

function StatusBadge({ status }: { status: HealthStatus }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium ${TONE_CLASS[statusTone(status)]}`}
      title={STATUS_HINTS[status]}
    >
      {STATUS_LABELS[status]}
    </span>
  )
}

function Kpi({
  label,
  value,
  hint,
  tone,
}: {
  label: string
  value: string
  hint?: string
  tone?: 'danger' | 'good' | 'warn'
}) {
  const color =
    tone === 'danger'
      ? 'text-red-700'
      : tone === 'good'
        ? 'text-emerald-700'
        : tone === 'warn'
          ? 'text-amber-700'
          : 'text-slate-900'
  return (
    <Card>
      <CardContent className="pt-5">
        <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {label}
        </div>
        <div className={`mt-1 text-2xl font-semibold ${color}`}>{value}</div>
        {hint ? <div className="mt-1 text-xs text-muted-foreground">{hint}</div> : null}
      </CardContent>
    </Card>
  )
}

/** Sinal curto de leitura do mês na grade de 12 meses. */
function CellMark({ value }: { value: number | null }) {
  if (value === null) {
    return (
      <span className="text-muted-foreground/40" title="Ainda não lançado">
        ·
      </span>
    )
  }
  if (value === 0) {
    return (
      <span className="font-semibold text-red-600" title="Não faturou no mês">
        0
      </span>
    )
  }
  return <span className="text-slate-700">{formatCompactBRL(value)}</span>
}

export default function ClientHealthPage() {
  const [accounts, setAccounts] = useState<ClientAccount[]>([])
  const [monthRecords, setMonthRecords] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [launchMonth, setLaunchMonth] = useState<string>('')
  const [draft, setDraft] = useState<Record<string, { client: string; our: string }>>({})
  const [saving, setSaving] = useState(false)

  const [importText, setImportText] = useState('')
  const [importing, setImporting] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const [accs, months] = await Promise.all([listClientAccounts(), listMonthRecords()])
      setAccounts(accs)
      setMonthRecords(months)
    } catch (err) {
      console.error('[Saude] falha ao carregar', err)
      setLoadError(
        'Não foi possível carregar o controle. Verifique se você está logado no painel e se a coleção crm_client_months já está publicada.',
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const monthsByAccount = useMemo(() => {
    const map: Record<string, any[]> = {}
    for (const rec of monthRecords) {
      const accId = typeof rec.account === 'string' ? rec.account : rec.account?.id
      if (!accId) continue
      if (!map[accId]) map[accId] = []
      map[accId].push(recordToMonthInput(rec))
    }
    return map
  }, [monthRecords])

  const currentMonth = useMemo(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  }, [])

  /**
   * Mês de referência: o último mês da base, NUNCA o mês corrente.
   * No início do mês ninguém faturou ainda e todos apareceriam atrasados.
   * Sem nenhum lançamento, usa o mês corrente só para permitir começar.
   */
  const referenceMonth = useMemo(() => {
    const all = monthRecords.map((rec) => ({
      month: String(rec.month || ''),
      clientRevenue: null,
      ourRevenue: null,
    }))
    return findReferenceMonth(all) || currentMonth
  }, [monthRecords, currentMonth])

  const hasAnyLaunch = monthRecords.length > 0

  const rows: ClientRow[] = useMemo(
    () =>
      accounts.map((account) => ({
        account,
        health: computeClientHealth(monthsByAccount[account.id] || [], { referenceMonth }),
      })),
    [accounts, monthsByAccount, referenceMonth],
  )

  const weight: Record<HealthStatus, number> = {
    parou_de_usar: 0,
    queda_forte: 1,
    uso_em_queda: 2,
    atrasou: 3,
    abaixo_do_normal: 4,
    a_lancar: 5,
    crescendo: 6,
    estavel: 7,
  }

  const sortedRows = useMemo(
    () =>
      [...rows].sort((a, b) => {
        const d = weight[a.health.status] - weight[b.health.status]
        if (d !== 0) return d
        return String(a.account.name).localeCompare(String(b.account.name), 'pt-BR')
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rows],
  )

  const summary = useMemo(() => {
    let clientRevenueRef = 0
    let ourRevenueRef = 0
    let risk = 0
    let growing = 0
    let toLaunch = 0
    for (const r of rows) {
      const ref = r.health.window[r.health.window.length - 1]
      if (ref && ref.clientRevenue !== null) clientRevenueRef += ref.clientRevenue
      if (ref && ref.ourRevenue !== null) ourRevenueRef += ref.ourRevenue
      if (
        r.health.status === 'parou_de_usar' ||
        r.health.status === 'uso_em_queda' ||
        r.health.status === 'queda_forte' ||
        r.health.status === 'atrasou'
      ) {
        risk++
      }
      if (r.health.status === 'crescendo') growing++
      if (r.health.status === 'a_lancar') toLaunch++
    }
    return {
      clientes: rows.length,
      clientRevenueRef,
      ourRevenueRef,
      pctRef: clientRevenueRef > 0 ? ourRevenueRef / clientRevenueRef : null,
      risk,
      growing,
      toLaunch,
    }
  }, [rows])

  const windowMonths = useMemo(() => monthRange(referenceMonth, 12), [referenceMonth])

  const launchMonths = useMemo(() => {
    const base = monthRange(referenceMonth, 12).slice().reverse()
    // O mês corrente entra no topo quando é posterior à referência: é onde se
    // lança o mês novo. Ele nunca vira referência por estar em branco.
    if (currentMonth > referenceMonth) return [shiftMonth(currentMonth, 1), currentMonth, ...base]
    return base
  }, [referenceMonth, currentMonth])

  // Draft do mês escolhido para lançamento
  useEffect(() => {
    if (!launchMonth) {
      setLaunchMonth(referenceMonth)
      return
    }
    const next: Record<string, { client: string; our: string }> = {}
    for (const a of accounts) {
      const rec = monthRecords.find(
        (m) =>
          (typeof m.account === 'string' ? m.account : m.account?.id) === a.id &&
          m.month === launchMonth,
      )
      next[a.id] = {
        client: rec && rec.client_revenue !== '' ? String(rec.client_revenue) : '',
        our: rec && rec.our_revenue !== '' ? String(rec.our_revenue) : '',
      }
    }
    setDraft(next)
  }, [launchMonth, accounts, monthRecords, referenceMonth])

  const launchFilled = useMemo(() => {
    let filled = 0
    for (const id of Object.keys(draft)) {
      const d = draft[id]
      if (d && (String(d.client).trim() !== '' || String(d.our).trim() !== '')) filled++
    }
    return filled
  }, [draft])

  const handleSaveMonth = async () => {
    setSaving(true)
    let created = 0
    let updated = 0
    let deleted = 0
    try {
      for (const a of accounts) {
        const d = draft[a.id] || { client: '', our: '' }
        const existing = monthRecords.find(
          (m) =>
            (typeof m.account === 'string' ? m.account : m.account?.id) === a.id &&
            m.month === launchMonth,
        )
        const currentClient = existing ? String(existing.client_revenue || '') : ''
        const currentOur = existing ? String(existing.our_revenue || '') : ''
        const norm = (v: string) => {
          const n = parseMoney(v)
          return n === null ? '' : n.toFixed(2)
        }
        // Nada mudou: não toca no registro (evita reescrever centenas de linhas).
        if (norm(d.client) === norm(currentClient) && norm(d.our) === norm(currentOur)) continue

        const res = await saveMonthEntry({
          accountId: a.id,
          month: launchMonth,
          clientRevenue: d.client,
          ourRevenue: d.our,
          existingId: existing ? existing.id : null,
        })
        if (res.action === 'created') created++
        else if (res.action === 'updated') updated++
        else if (res.action === 'deleted') deleted++
      }
      if (created + updated + deleted === 0) {
        toast.info('Nada para salvar: os valores estão iguais aos já gravados.')
      } else {
        toast.success(
          `${monthLongLabel(launchMonth)}: ${created} lançamento(s) novo(s), ${updated} atualizado(s)${deleted ? `, ${deleted} esvaziado(s)` : ''}.`,
        )
      }
      await load()
    } catch (err) {
      console.error(err)
      toast.error(
        String((err as Error).message || 'Erro ao salvar. Os valores não foram perdidos.'),
      )
    } finally {
      setSaving(false)
    }
  }

  const handleImport = async () => {
    const parsed = parseClientCsv(importText)
    if (parsed.errors.length > 0) {
      toast.error(`${parsed.errors.length} linha(s) com problema. Corrija antes de importar.`)
      return
    }
    if (parsed.rows.length === 0) {
      toast.error('Nenhuma linha de dados encontrada.')
      return
    }
    setImporting(true)
    try {
      const out = await importMonthRows(parsed.rows)
      toast.success(
        `Importado: ${out.monthsCreated} mês(es) novo(s), ${out.monthsUpdated} atualizado(s), ${out.accountsCreated} cliente(s) criado(s).`,
      )
      setImportText('')
      await load()
    } catch (err) {
      console.error(err)
      toast.error('Falha na importação. Nada foi apagado; confira as linhas já importadas.')
    } finally {
      setImporting(false)
    }
  }

  const exportCsv = () => {
    const lines: string[] = ['cliente;cnpj;mes;faturamento_cliente;nossa_receita']
    for (const r of rows) {
      for (const cell of r.health.window) {
        if (cell.clientRevenue === null && cell.ourRevenue === null) continue
        const c = cell.clientRevenue === null ? '' : cell.clientRevenue.toFixed(2).replace('.', ',')
        const o = cell.ourRevenue === null ? '' : cell.ourRevenue.toFixed(2).replace('.', ',')
        lines.push([r.account.name, r.account.cnpj || '', cell.month, c, o].join(';'))
      }
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `saude-clientes-${referenceMonth}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const riskRows = sortedRows.filter((r) =>
    ['parou_de_usar', 'uso_em_queda', 'atrasou', 'queda_forte'].includes(r.health.status),
  )
  const attentionRows = sortedRows.filter((r) => r.health.status === 'abaixo_do_normal')
  const growingRows = sortedRows.filter((r) => r.health.status === 'crescendo')
  const toLaunchRows = sortedRows.filter((r) => r.health.status === 'a_lancar')

  const reajusteRows = useMemo(
    () =>
      [...rows]
        .filter((r) => r.health.pct !== null)
        .sort((a, b) => (a.health.pct || 0) - (b.health.pct || 0)),
    [rows],
  )

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Carregando a saúde dos clientes...
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-2xl font-bold">
            <HeartPulse className="h-6 w-6 text-sky-600" />
            Saúde dos Clientes
          </h2>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
            O que a ibisoft cobra é uma coisa; quanto o cliente fatura dentro do sistema é outra. É
            o segundo número que mostra se ele está usando, crescendo ou saindo.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="gap-1">
            <CalendarRange className="h-3.5 w-3.5" />
            Mês de referência: {hasAnyLaunch ? monthLongLabel(referenceMonth) : 'sem lançamento'}
          </Badge>
          <Button variant="outline" size="sm" onClick={load}>
            <RefreshCw className="mr-2 h-4 w-4" /> Atualizar
          </Button>
        </div>
      </div>

      {loadError ? (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-5 text-sm text-red-800">{loadError}</CardContent>
        </Card>
      ) : null}

      {!hasAnyLaunch ? (
        <Card className="border-sky-200 bg-sky-50">
          <CardContent className="space-y-2 pt-5 text-sm text-sky-900">
            <div className="flex items-center gap-2 font-semibold">
              <Info className="h-4 w-4" /> Ainda não há nenhum mês lançado
            </div>
            <p>
              Comece pela aba <strong>Lançamento mensal</strong> ou cole a base dos 20 clientes em{' '}
              <strong>Importar base</strong>. Enquanto não houver lançamento, todo cliente aparece
              como “A lançar” — isso é correto, não é um cliente parado.
            </p>
          </CardContent>
        </Card>
      ) : null}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <Kpi
          label="Clientes ativos"
          value={String(summary.clientes)}
          hint="Contas com situação “cliente” no CRM"
        />
        <Kpi
          label={`Faturamento dos clientes · ${monthLabel(referenceMonth)}`}
          value={formatBRL(summary.clientRevenueRef)}
          hint="Total que eles venderam no nosso sistema"
        />
        <Kpi
          label={`Nossa receita · ${monthLabel(referenceMonth)}`}
          value={formatBRL(summary.ourRevenueRef)}
          hint="Total que a ibisoft cobrou no mês"
        />
        <Kpi
          label="Participação no mês"
          value={formatPct(summary.pctRef)}
          hint={`Benchmark ERP PME: ${formatPct(BENCHMARK_MIN, 1)} a ${formatPct(BENCHMARK_MAX, 1)}`}
        />
        <Kpi
          label="Risco de sair"
          value={String(summary.risk)}
          hint={`${summary.growing} crescendo · ${summary.toLaunch} a lançar`}
          tone={summary.risk > 0 ? 'danger' : 'good'}
        />
      </div>

      <Tabs defaultValue="visao" className="space-y-4">
        <TabsList className="flex h-auto flex-wrap">
          <TabsTrigger value="visao">Visão geral</TabsTrigger>
          <TabsTrigger value="lancamento">Lançamento mensal</TabsTrigger>
          <TabsTrigger value="alertas">
            Alertas
            {summary.risk > 0 ? (
              <span className="ml-2 rounded-full bg-red-600 px-1.5 text-[10px] font-bold text-white">
                {summary.risk}
              </span>
            ) : null}
          </TabsTrigger>
          <TabsTrigger value="reajuste">Reajuste</TabsTrigger>
          <TabsTrigger value="importar">Importar base</TabsTrigger>
        </TabsList>

        {/* ------------------------------ VISÃO GERAL ------------------------------ */}
        <TabsContent value="visao" className="space-y-3">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Faturamento dos últimos 12 meses</CardTitle>
              <CardDescription>
                Cada valor é o faturamento do cliente no nosso sistema. “·” é mês em branco (ainda
                não lançado) e <span className="font-semibold text-red-600">0</span> é mês lançado
                sem faturamento — são coisas diferentes.
              </CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="sticky left-0 z-10 min-w-[190px] bg-card">
                      Cliente
                    </TableHead>
                    {windowMonths.map((m) => (
                      <TableHead key={m} className="whitespace-nowrap px-2 text-right text-xs">
                        {monthLabel(m)}
                      </TableHead>
                    ))}
                    <TableHead className="whitespace-nowrap px-2 text-right">Média/mês</TableHead>
                    <TableHead className="whitespace-nowrap px-2 text-right">Último mês</TableHead>
                    <TableHead className="whitespace-nowrap px-2 text-right">
                      Var. vs média
                    </TableHead>
                    <TableHead className="whitespace-nowrap px-2 text-center">
                      Meses sem faturar
                    </TableHead>
                    <TableHead className="whitespace-nowrap px-2">Situação</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedRows.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={windowMonths.length + 6}
                        className="text-center text-muted-foreground"
                      >
                        Nenhum cliente cadastrado com situação “cliente” no CRM.{' '}
                        <a className="underline" href="/admin/crm_accounts">
                          Cadastrar contas
                        </a>
                      </TableCell>
                    </TableRow>
                  ) : null}
                  {sortedRows.map((r) => {
                    const last = r.health.lastLaunched
                    return (
                      <TableRow key={r.account.id}>
                        <TableCell className="sticky left-0 z-10 bg-card font-medium">
                          {r.account.name}
                          {r.account.cnpj ? (
                            <div className="text-xs text-muted-foreground">{r.account.cnpj}</div>
                          ) : null}
                        </TableCell>
                        {r.health.window.map((cell) => (
                          <TableCell
                            key={cell.month}
                            className="px-2 text-right text-xs tabular-nums"
                          >
                            <CellMark value={cell.clientRevenue} />
                          </TableCell>
                        ))}
                        <TableCell className="whitespace-nowrap px-2 text-right text-xs tabular-nums">
                          {formatCompactBRL(r.health.avgClientRevenue)}
                        </TableCell>
                        <TableCell className="whitespace-nowrap px-2 text-right text-xs tabular-nums">
                          {last ? formatCompactBRL(last.clientRevenue) : '—'}
                        </TableCell>
                        <TableCell
                          className={`whitespace-nowrap px-2 text-right text-xs tabular-nums ${
                            (r.health.variationPct || 0) <= -0.15
                              ? 'text-red-600'
                              : (r.health.variationPct || 0) >= 0.25
                                ? 'text-emerald-600'
                                : ''
                          }`}
                        >
                          {formatVariation(r.health.variationPct)}
                        </TableCell>
                        <TableCell className="px-2 text-center text-xs">
                          {r.health.zeroMonths > 0 ? (
                            <span className="font-medium text-red-600">{r.health.zeroMonths}</span>
                          ) : (
                            <span className="text-muted-foreground">0</span>
                          )}
                        </TableCell>
                        <TableCell className="px-2">
                          <StatusBadge status={r.health.status} />
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>
              Mês de referência fixo em {monthLongLabel(referenceMonth)}: o último mês com
              lançamento na base, nunca o mês corrente.
            </span>
            <Button variant="outline" size="sm" onClick={exportCsv}>
              <Download className="mr-2 h-4 w-4" /> Exportar CSV
            </Button>
          </div>
        </TabsContent>

        {/* ---------------------------- LANÇAMENTO MENSAL ---------------------------- */}
        <TabsContent value="lancamento" className="space-y-3">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <CardTitle className="text-base">Lançamento mensal</CardTitle>
                  <CardDescription className="max-w-2xl">
                    Dois números por cliente, nunca misturados. Em branco significa “ainda não
                    lancei” e não grava nada; digite <strong>0</strong> quando o cliente não faturou
                    no mês.
                  </CardDescription>
                </div>
                <div className="flex items-end gap-2">
                  <div className="w-44">
                    <Label className="mb-1 block text-xs">Mês</Label>
                    <Select value={launchMonth} onValueChange={setLaunchMonth}>
                      <SelectTrigger>
                        <SelectValue placeholder="Escolha o mês" />
                      </SelectTrigger>
                      <SelectContent className="max-h-72">
                        {launchMonths.map((m) => (
                          <SelectItem key={m} value={m}>
                            {monthLongLabel(m)}
                            {m === referenceMonth ? ' · referência' : ''}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <Button onClick={handleSaveMonth} disabled={saving}>
                    {saving ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="mr-2 h-4 w-4" />
                    )}
                    Salvar mês
                  </Button>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
                <Badge
                  variant={
                    accounts.length > 0 && launchFilled === accounts.length ? 'default' : 'outline'
                  }
                >
                  {launchFilled} de {accounts.length} clientes preenchidos
                </Badge>
                {launchFilled > 0 && launchFilled < accounts.length ? (
                  <span className="text-amber-700">
                    Os {accounts.length - launchFilled} em branco continuam como “não lançado” e não
                    contam como mês sem faturar.
                  </span>
                ) : null}
              </div>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="min-w-[200px]">Cliente</TableHead>
                    <TableHead className="min-w-[180px]">
                      Faturamento do cliente no mês (R$)
                      <div className="text-xs font-normal text-muted-foreground">
                        Quanto ele vendeu no nosso sistema
                      </div>
                    </TableHead>
                    <TableHead className="min-w-[160px]">
                      Nossa receita no mês (R$)
                      <div className="text-xs font-normal text-muted-foreground">
                        Quanto a ibisoft cobrou
                      </div>
                    </TableHead>
                    <TableHead className="min-w-[90px] text-right">Participação</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {accounts.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center text-muted-foreground">
                        Nenhum cliente ativo no CRM.{' '}
                        <a className="underline" href="/admin/crm_accounts/new">
                          Cadastrar o primeiro cliente
                        </a>
                      </TableCell>
                    </TableRow>
                  ) : null}
                  {accounts.map((a) => {
                    const d = draft[a.id] || { client: '', our: '' }
                    const clientN = parseMoney(d.client)
                    const ourN = parseMoney(d.our)
                    const pct =
                      clientN !== null && clientN > 0 && ourN !== null ? ourN / clientN : null
                    return (
                      <TableRow key={a.id}>
                        <TableCell className="font-medium">{a.name}</TableCell>
                        <TableCell>
                          <Input
                            inputMode="decimal"
                            placeholder="em branco = não lançado"
                            value={d.client}
                            onChange={(ev) =>
                              setDraft((prev) => ({
                                ...prev,
                                [a.id]: { ...d, client: ev.target.value },
                              }))
                            }
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            inputMode="decimal"
                            placeholder="em branco = não lançado"
                            value={d.our}
                            onChange={(ev) =>
                              setDraft((prev) => ({
                                ...prev,
                                [a.id]: { ...d, our: ev.target.value },
                              }))
                            }
                          />
                        </TableCell>
                        <TableCell className="text-right text-xs tabular-nums">
                          {formatPct(pct)}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
          <Card className="border-slate-200 bg-slate-50">
            <CardContent className="pt-4 text-xs text-slate-700">
              <strong>Como o valor é interpretado.</strong> “1.234,56” e “1234.56” valem o mesmo.
              Campo vazio apaga o lançamento daquele mês (volta a “não lançado”). Se você esvaziar
              um mês que já existia, ele deixa de contar como mês sem faturar — é assim de
              propósito.
            </CardContent>
          </Card>
        </TabsContent>

        {/* -------------------------------- ALERTAS -------------------------------- */}
        <TabsContent value="alertas" className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="border-red-200">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base text-red-800">
                  <AlertTriangle className="h-4 w-4" />
                  Risco de sair ({riskRows.length})
                </CardTitle>
                <CardDescription>
                  Parou de usar, uso em queda, atrasou ou queda forte. Estes pedem conversa esta
                  semana.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {riskRows.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Nenhum cliente em risco na janela.
                  </p>
                ) : null}
                {riskRows.map((r) => (
                  <div
                    key={r.account.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-red-100 bg-white p-2 text-sm"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium">{r.account.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {STATUS_HINTS[r.health.status]}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="whitespace-nowrap text-xs tabular-nums text-muted-foreground">
                        {r.health.lastPositive
                          ? `última venda: ${monthLabel(r.health.lastPositive.month)}`
                          : 'nunca faturou'}
                      </span>
                      <StatusBadge status={r.health.status} />
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="border-emerald-200">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base text-emerald-800">
                  <Rocket className="h-4 w-4" />
                  Crescendo — hora de vender mais ({growingRows.length})
                </CardTitle>
                <CardDescription>
                  Faturando 25% ou mais acima da média. Momento de expansão: módulo novo, estação
                  nova, força de vendas.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {growingRows.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Nenhum cliente crescendo com força na janela.
                  </p>
                ) : null}
                {growingRows.map((r) => (
                  <div
                    key={r.account.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-emerald-100 bg-white p-2 text-sm"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium">{r.account.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {formatVariation(r.health.variationPct)} vs média · último mês{' '}
                        {r.health.lastLaunched
                          ? formatBRL(r.health.lastLaunched.clientRevenue)
                          : '—'}
                      </div>
                    </div>
                    <div className="text-right text-xs tabular-nums">
                      <div>{formatPct(r.health.pct)} de participação</div>
                      {r.health.gapToMax && r.health.gapToMax > 0 ? (
                        <div className="text-muted-foreground">
                          cabe +{formatBRL(r.health.gapToMax)} até 2%
                        </div>
                      ) : null}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">
                  Abaixo do normal ({attentionRows.length})
                </CardTitle>
                <CardDescription>
                  Entre 15% e 30% abaixo da média: ainda dá tempo de agir.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {attentionRows.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Nenhum.</p>
                ) : null}
                {attentionRows.map((r) => (
                  <div key={r.account.id} className="flex items-center justify-between text-sm">
                    <span className="truncate">{r.account.name}</span>
                    <span className="tabular-nums text-amber-700">
                      {formatVariation(r.health.variationPct)}
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <CircleDashed className="h-4 w-4" />A lançar ({toLaunchRows.length})
                </CardTitle>
                <CardDescription>
                  Nenhum lançamento e meses em branco. Não é cliente parado: é lançamento faltando.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {toLaunchRows.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Nenhum.</p>
                ) : null}
                {toLaunchRows.map((r) => (
                  <div key={r.account.id} className="flex items-center justify-between text-sm">
                    <span className="truncate">{r.account.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {r.health.pendingMonths} mês(es) em branco
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* -------------------------------- REAJUSTE -------------------------------- */}
        <TabsContent value="reajuste" className="space-y-3">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Participação atual e espaço de reajuste</CardTitle>
              <CardDescription className="max-w-3xl">
                Participação = nossa receita ÷ faturamento do cliente, no mês mais recente em que os
                dois números existem e o faturamento é maior que zero. Benchmark de ERP para PME:{' '}
                {formatPct(BENCHMARK_MIN, 1)} a {formatPct(BENCHMARK_MAX, 1)}. “Falta para 0,5%” é
                só a diferença matemática — reajuste passa por contrato e relacionamento.
              </CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="min-w-[180px]">Cliente</TableHead>
                    <TableHead className="text-right">Mês base</TableHead>
                    <TableHead className="text-right">Faturamento do cliente</TableHead>
                    <TableHead className="text-right">Nossa receita</TableHead>
                    <TableHead className="text-right">Participação</TableHead>
                    <TableHead className="text-right">Falta para 0,5%</TableHead>
                    <TableHead className="text-right">Teto de 2,0%</TableHead>
                    <TableHead>Leitura</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reajusteRows.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center text-muted-foreground">
                        Sem meses com os dois valores lançados. Lance faturamento e receita do mesmo
                        mês para calcular a participação.
                      </TableCell>
                    </TableRow>
                  ) : null}
                  {reajusteRows.map((r) => {
                    const pct = r.health.pct || 0
                    const below = pct < BENCHMARK_MIN
                    const above = pct > BENCHMARK_MAX
                    return (
                      <TableRow key={r.account.id}>
                        <TableCell className="font-medium">{r.account.name}</TableCell>
                        <TableCell className="text-right text-xs">
                          {r.health.pctMonth ? monthLabel(r.health.pctMonth) : '—'}
                        </TableCell>
                        <TableCell className="text-right text-xs tabular-nums">
                          {formatBRL(r.health.clientRevenuePctMonth)}
                        </TableCell>
                        <TableCell className="text-right text-xs tabular-nums">
                          {formatBRL(r.health.ourRevenuePctMonth)}
                        </TableCell>
                        <TableCell className="text-right text-sm font-medium tabular-nums">
                          {formatPct(pct)}
                        </TableCell>
                        <TableCell className="text-right text-xs tabular-nums">
                          {below && r.health.gapToMin !== null ? (
                            <span className="font-medium text-amber-700">
                              {formatBRL(r.health.gapToMin)}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right text-xs tabular-nums">
                          {formatBRL(r.health.ourRevenueAtMax)}
                        </TableCell>
                        <TableCell className="text-xs">
                          {below ? (
                            <span className="inline-flex items-center gap-1 text-amber-700">
                              <TrendingUp className="h-3.5 w-3.5" /> abaixo do benchmark
                            </span>
                          ) : above ? (
                            <span className="inline-flex items-center gap-1 text-red-700">
                              <TrendingDown className="h-3.5 w-3.5" /> acima do teto
                            </span>
                          ) : (
                            <span className="text-emerald-700">dentro da faixa</span>
                          )}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ------------------------------ IMPORTAR BASE ------------------------------ */}
        <TabsContent value="importar" className="space-y-3">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <Upload className="h-4 w-4" /> Importar a base dos clientes
              </CardTitle>
              <CardDescription className="max-w-3xl">
                Cole o conteúdo da planilha (CSV) — separador <strong>;</strong> ou{' '}
                <strong>vírgula</strong>, com ou sem cabeçalho. Ordem das colunas: cliente; cnpj;
                mês; faturamento do cliente; nossa receita. O CNPJ é opcional, mas ajuda a casar com
                a conta certa.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => setImportText(importTemplate())}>
                  <ClipboardPaste className="mr-2 h-4 w-4" /> Colar modelo de exemplo
                </Button>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm hover:bg-accent">
                  <Upload className="h-4 w-4" /> Escolher arquivo CSV
                  <input
                    type="file"
                    accept=".csv,.txt,text/csv"
                    className="hidden"
                    onChange={async (ev) => {
                      const file = ev.target.files?.[0]
                      if (!file) return
                      const text = await file.text()
                      setImportText(text)
                      toast.info(`Arquivo carregado: ${file.name}`)
                    }}
                  />
                </label>
                <Button onClick={handleImport} disabled={importing || importText.trim() === ''}>
                  {importing ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="mr-2 h-4 w-4" />
                  )}
                  Importar
                </Button>
              </div>
              <Textarea
                className="min-h-[220px] font-mono text-xs"
                value={importText}
                onChange={(ev) => setImportText(ev.target.value)}
                placeholder={importTemplate()}
              />
              <div className="text-xs text-muted-foreground">
                <strong>O que a importação faz:</strong> cria o cliente que ainda não existe
                (situação “cliente”, origem “base atual”), atualiza o mês que já existe e deixa
                intacto o valor que está em branco na planilha. Nada é apagado.
                <br />
                Mês aceito como AAAA-MM, MM/AAAA ou mar/2026. Valor como 1.234,56 ou 1234.56. Célula
                vazia = não lançado (não é zero).
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <div className="rounded-md border bg-muted/30 p-3 text-xs text-muted-foreground">
        <strong>Ordem das regras de situação:</strong>{' '}
        {STATUS_ORDER.map((s) => STATUS_LABELS[s]).join(' → ')}. A primeira que se aplica é a que
        aparece. O % nunca mistura meses diferentes nem usa mês em que o cliente não faturou.
      </div>
    </div>
  )
}
