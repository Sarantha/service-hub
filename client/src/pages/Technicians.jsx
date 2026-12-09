import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from 'recharts'
import {
  IconTrophy, IconClockHour4, IconTool, IconInbox, IconRefresh, IconAlertTriangle,
} from '@tabler/icons-react'
import ChartTooltip from '../components/charts/ChartTooltip'
import { CHART_COLORS } from '../components/charts/chartColors'
import { useAuth } from '../context/AuthContext'
import { getTechnicianStats } from '../services/techniciansService'

const DATE_RANGES = ['This Month', 'Last Month', 'This Year', 'Custom Range']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const initials = (name = '') => name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase() || '?'
const slug = (name = '') => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

// Hours → "45 min" / "5.2 h" / "1.8 days"
const fmtTurnaround = (h) => {
  if (h == null) return '—'
  if (h < 1) return `${Math.max(1, Math.round(h * 60))} min`
  if (h < 48) return `${h.toFixed(1)} h`
  return `${(h / 24).toFixed(1)} days`
}

const fmtDate = (d) => {
  if (!d) return '—'
  const x = new Date(d)
  return `${x.getDate()} ${MONTHS[x.getMonth()]}`
}

// Trend bucket ids: '2026-12-05' (day), '2026-W49' (week), '2026-12' (month).
const bucketLabel = (b) => {
  if (/^\d{4}-\d{2}-\d{2}$/.test(b)) { const [, m, d] = b.split('-'); return `${MONTHS[+m - 1]} ${+d}` }
  if (/^\d{4}-W\d{2}$/.test(b)) return `Wk ${+b.slice(6)}`
  if (/^\d{4}-\d{2}$/.test(b)) return MONTHS[+b.slice(5) - 1]
  return b
}

const Kpi = ({ id, icon: Icon, label, value, sub, tone = 'default' }) => (
  <div
    id={id}
    className="relative overflow-hidden bg-white border border-slate-100 rounded-lg p-4 before:absolute before:inset-x-0 before:top-0 before:h-[3px] before:bg-gradient-to-r before:from-brandBlue before:to-blueGlow"
  >
    <div className="flex items-center justify-between mb-2">
      <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-slate-500">{label}</span>
      <Icon size={16} className={tone === 'warn' ? 'text-amber-500' : 'text-slate-300'} />
    </div>
    <div data-testid="kpi-value" className={`font-display text-[30px] font-bold leading-none tracking-tight ${tone === 'warn' ? 'text-amber-600' : 'text-navy'}`}>{value}</div>
    {sub && <div className="text-[11px] text-slate-500 mt-1.5">{sub}</div>}
  </div>
)

const RankBadge = ({ rank }) => {
  if (!rank) return <span className="text-[12px] text-slate-300">—</span>
  const tones = ['bg-amber-100 text-amber-700', 'bg-slate-200 text-slate-700', 'bg-orange-100 text-orange-700']
  return (
    <span className={`grid place-items-center w-6 h-6 rounded-full text-[11px] font-bold ${tones[rank - 1] || 'bg-slate-50 text-slate-500'}`}>{rank}</span>
  )
}

/**
 * Technician performance — jobs completed per technician for a date range,
 * turnaround and live workload. Super Admin / Service Advisor only.
 */
export const Technicians = () => {
  const { activeBranchId, user } = useAuth()
  const [range, setRange] = useState('This Month')
  const [custom, setCustom] = useState({ startDate: '', endDate: '' })
  const [state, setState] = useState({ data: null, loading: true, error: '' })

  const load = useCallback(async () => {
    if (range === 'Custom Range' && !(custom.startDate && custom.endDate)) return
    setState((s) => ({ ...s, loading: true, error: '' }))
    try {
      const params = range === 'Custom Range' ? { range, ...custom } : { range }
      const res = await getTechnicianStats(params)
      setState({ data: res.data?.data ?? null, loading: false, error: '' })
    } catch (err) {
      setState((s) => ({ ...s, loading: false, error: err.message || 'Could not load technician performance.' }))
    }
  }, [range, custom])

  useEffect(() => {
    load()
  }, [load, activeBranchId])

  const data = state.data
  const team = data?.team
  const rows = data?.technicians ?? []
  const chartRows = rows.filter((r) => r.completedJobs > 0).slice(0, 8)
  const trend = (data?.trend ?? []).map((t) => ({ ...t, label: bucketLabel(t.bucket) }))
  const showBranch = user?.role === 'Super Admin' && !activeBranchId

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="page-title">Technicians</h1>
          <div className="text-[12px] text-slate-500 mt-0.5">Jobs completed, turnaround and current workload per technician</div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {range === 'Custom Range' && (
            <>
              <input id="tp-start" type="date" value={custom.startDate} onChange={(e) => setCustom((c) => ({ ...c, startDate: e.target.value }))} className="form-input !h-8 !py-0 !text-xs w-[140px]" aria-label="Start date" />
              <input id="tp-end" type="date" value={custom.endDate} onChange={(e) => setCustom((c) => ({ ...c, endDate: e.target.value }))} className="form-input !h-8 !py-0 !text-xs w-[140px]" aria-label="End date" />
            </>
          )}
          <select id="tp-range" value={range} onChange={(e) => setRange(e.target.value)} className="form-input !h-8 !py-0 !text-xs w-[150px]" aria-label="Date range">
            {DATE_RANGES.map((r) => <option key={r}>{r}</option>)}
          </select>
          <button type="button" id="tp-refresh" onClick={load} className="btn-secondary !h-8 !px-3 !text-xs flex items-center gap-1.5" aria-label="Refresh">
            <IconRefresh size={13} className={state.loading ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>
      </div>

      {state.error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-[12px] text-red-700">
          <IconAlertTriangle size={15} /> {state.error}
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Kpi
          id="tp-kpi-completed" icon={IconTrophy} label="Jobs Completed"
          value={team ? team.completedJobs : '—'}
          sub={team?.topPerformer ? `Top: ${team.topPerformer.name} (${team.topPerformer.completedJobs})` : `${data?.range?.label ?? range}`}
        />
        <Kpi
          id="tp-kpi-turnaround" icon={IconClockHour4} label="Avg Turnaround"
          value={team ? fmtTurnaround(team.avgTurnaroundHours) : '—'}
          sub="Work started → completed"
        />
        <Kpi
          id="tp-kpi-active" icon={IconTool} label="Active Jobs"
          value={team ? team.activeJobs : '—'}
          sub={team ? `${team.awaitingParts} awaiting parts · ${team.technicianCount} technicians` : ''}
        />
        <Kpi
          id="tp-kpi-unassigned" icon={IconInbox} label="Unassigned Jobs"
          value={team ? team.unassignedOpenJobs : '—'}
          tone={team?.unassignedOpenJobs > 0 ? 'warn' : 'default'}
          sub={team?.unassignedOpenJobs > 0 ? <Link to="/jobcards" className="text-brandBlue font-semibold hover:underline">Assign from Job Cards →</Link> : 'Every open job has a technician'}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Leaderboard */}
        <div className="xl:col-span-2 bg-white border border-slate-100 rounded-lg overflow-hidden">
          <div className="flex items-center justify-between px-4 pt-4 pb-3">
            <div className="text-[13px] font-semibold text-slate-800">Leaderboard</div>
            <div className="text-[11px] text-slate-400">{data?.range?.label ?? range}</div>
          </div>
          <div className="overflow-x-auto">
            <table id="tp-table" className="w-full min-w-[720px]">
              <thead>
                <tr className="border-y border-slate-100 bg-slate-50/60">
                  {['#', 'Technician', 'Completed', 'Avg turnaround', 'Active now', 'Last completed', 'Most done'].map((h, i) => (
                    <th key={h} className={`px-4 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 ${i >= 2 && i <= 4 ? 'text-right' : 'text-left'}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {state.loading && !data && (
                  <tr><td colSpan={7} className="px-4 py-10 text-center text-[12px] text-slate-400">Loading…</td></tr>
                )}
                {data && rows.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center">
                      <div className="text-[13px] font-semibold text-slate-700">No technicians yet</div>
                      <div className="text-[12px] text-slate-500 mt-1">Add technician accounts under Settings → User Management.</div>
                    </td>
                  </tr>
                )}
                {rows.map((r) => (
                  <tr key={r._id} id={`tp-row-${slug(r.name)}`} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/60 transition-colors">
                    <td className="px-4 py-3"><RankBadge rank={r.rank} /></td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <span className="grid place-items-center w-8 h-8 rounded-full bg-brandPale text-brandBlue text-[11px] font-bold flex-shrink-0">{initials(r.name)}</span>
                        <div className="min-w-0">
                          <div className="text-[13px] font-semibold text-slate-800 truncate flex items-center gap-1.5">
                            {r.name}
                            {r.status !== 'Active' && <span className="text-[9px] font-bold uppercase text-red-600 bg-red-50 px-1 py-0.5 rounded">Suspended</span>}
                          </div>
                          {showBranch && r.branch?.code && <div className="text-[11px] text-slate-400">{r.branch.name}</div>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div data-testid="completed" className="text-[14px] font-bold text-navy">{r.completedJobs}</div>
                      <div className="mt-1 ml-auto w-20 h-[4px] rounded-full bg-slate-100 overflow-hidden" title={`${r.sharePct}% of team`}>
                        <div className="h-full rounded-full bg-gradient-to-r from-brandBlue to-blueGlow" style={{ width: `${r.sharePct}%` }} />
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right text-[12px] text-slate-700">{fmtTurnaround(r.avgTurnaroundHours)}</td>
                    <td className="px-4 py-3 text-right">
                      <span data-testid="active" className="text-[12px] font-semibold text-slate-800">{r.activeJobs}</span>
                      {r.awaitingParts > 0 && <div className="text-[10px] text-amber-600">{r.awaitingParts} awaiting parts</div>}
                    </td>
                    <td className="px-4 py-3 text-[12px] text-slate-600">{fmtDate(r.lastCompletedAt)}</td>
                    <td className="px-4 py-3 text-[12px] text-slate-600 whitespace-nowrap">{r.topServiceType || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Charts */}
        <div className="space-y-4">
          <div className="bg-white border border-slate-100 rounded-lg p-4">
            <div className="text-[13px] font-semibold text-slate-800 mb-3">Completed by technician</div>
            {chartRows.length === 0 ? (
              <div className="h-[180px] grid place-items-center text-[12px] text-slate-400">No jobs completed in this period.</div>
            ) : (
              <ResponsiveContainer width="100%" height={Math.max(160, chartRows.length * 36)}>
                <BarChart data={chartRows} layout="vertical" margin={{ top: 0, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid horizontal={false} stroke={CHART_COLORS.gridLine} />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: CHART_COLORS.axisText }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="name" width={96} tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: CHART_COLORS.brandPale }} />
                  <Bar dataKey="completedJobs" name="Completed" radius={[0, 4, 4, 0]} barSize={16}>
                    {chartRows.map((r, i) => <Cell key={r._id} fill={i === 0 ? CHART_COLORS.brandBlue : CHART_COLORS.blueGlow} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="bg-white border border-slate-100 rounded-lg p-4">
            <div className="text-[13px] font-semibold text-slate-800 mb-3">Team completions over time</div>
            {trend.length === 0 ? (
              <div className="h-[140px] grid place-items-center text-[12px] text-slate-400">Nothing to chart yet.</div>
            ) : (
              <ResponsiveContainer width="100%" height={150}>
                <BarChart data={trend} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke={CHART_COLORS.gridLine} />
                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: CHART_COLORS.axisText }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: CHART_COLORS.axisText }} axisLine={false} tickLine={false} />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: CHART_COLORS.brandPale }} />
                  <Bar dataKey="completed" name="Completed" fill={CHART_COLORS.brandBlue} radius={[3, 3, 0, 0]} maxBarSize={22} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Technicians
