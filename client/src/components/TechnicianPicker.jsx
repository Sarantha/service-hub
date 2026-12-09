import { IconCheck, IconUserOff, IconLoader2, IconAlertTriangle, IconRefresh } from '@tabler/icons-react'

const initials = (name = '') =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase() || '?'

const slug = (name = '') => name.split(' ')[0].toLowerCase().replace(/[^a-z0-9]/g, '')

/**
 * Selectable list of real technicians with their live workload: active
 * jobs, jobs waiting on parts and jobs completed this month. Used by the
 * New Job Card wizard and the Job Card "Assign technician" dialog.
 *
 * value: selected technician _id ('' = unassigned). Suspended technicians
 * are shown but can't be picked.
 */
export const TechnicianPicker = ({
  technicians = [], loading = false, error = '', onRetry,
  value = '', onChange, showBranch = false, idPrefix = 'tech',
}) => {
  if (loading) {
    return (
      <div className="flex items-center gap-2 text-[12px] text-slate-500 py-6 justify-center">
        <IconLoader2 size={15} className="animate-spin text-brandBlue" /> Loading technicians…
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3">
        <span className="flex items-center gap-2 text-[12px] text-red-700"><IconAlertTriangle size={15} /> {error}</span>
        {onRetry && (
          <button type="button" onClick={onRetry} className="flex items-center gap-1 text-[12px] font-semibold text-red-700 hover:underline">
            <IconRefresh size={13} /> Retry
          </button>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-2" role="radiogroup" aria-label="Technician">
      {technicians.length === 0 && (
        <div id={`${idPrefix}-empty`} className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 py-5 text-center">
          <div className="text-[13px] font-semibold text-slate-700">No technicians in this branch yet</div>
          <div className="text-[12px] text-slate-500 mt-1">A Super Admin can add technician accounts under Settings → User Management.</div>
        </div>
      )}

      {technicians.map((t) => {
        const selected = value === t._id
        const suspended = t.status !== 'Active'
        return (
          <button
            key={t._id}
            type="button"
            role="radio"
            aria-checked={selected}
            id={`${idPrefix}-${slug(t.name)}`}
            data-technician-id={t._id}
            disabled={suspended}
            onClick={() => onChange?.(t._id)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg border text-left transition-all duration-150
              ${selected ? 'border-brandBlue bg-brandPale ring-2 ring-brandBlue/15' : 'border-slate-200 bg-white hover:border-slate-300'}
              ${suspended ? 'opacity-55 cursor-not-allowed' : 'cursor-pointer'}`}
          >
            <span className={`grid place-items-center w-9 h-9 rounded-full text-[12px] font-bold flex-shrink-0
              ${selected ? 'bg-brandBlue text-white' : 'bg-slate-100 text-slate-600'}`}>
              {initials(t.name)}
            </span>
            <span className="flex-1 min-w-0">
              <span className={`flex items-center gap-2 text-[13px] font-semibold ${selected ? 'text-brandBlue' : 'text-slate-800'}`}>
                <span className="truncate">{t.name}</span>
                {suspended && <span className="text-[10px] font-bold uppercase tracking-wide text-red-600 bg-red-50 px-1.5 py-0.5 rounded">Suspended</span>}
                {showBranch && t.branch?.code && <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">{t.branch.code}</span>}
              </span>
              <span className="block text-[11px] text-slate-500 mt-0.5">
                <span data-testid="active-jobs">{t.activeJobs} active {t.activeJobs === 1 ? 'job' : 'jobs'}</span>
                {t.awaitingParts > 0 && <> · {t.awaitingParts} awaiting parts</>}
                {' · '}{t.completedThisMonth} completed this month
              </span>
            </span>
            <span className="w-24 hidden sm:block" aria-hidden="true">
              <span className="block h-[4px] bg-slate-100 rounded-full overflow-hidden">
                <span
                  className={`block h-full rounded-full transition-[width] duration-500 ${t.loadPct >= 80 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                  style={{ width: `${t.activeJobs > 0 ? Math.max(t.loadPct, 8) : 0}%` }}
                />
              </span>
              <span className="block text-[10px] text-slate-400 mt-0.5 text-right">{t.activeJobs === 0 ? 'Free' : 'Workload'}</span>
            </span>
            {selected && (
              <span className="grid place-items-center w-5 h-5 rounded-full bg-brandBlue flex-shrink-0">
                <IconCheck size={11} className="text-white" />
              </span>
            )}
          </button>
        )
      })}

      <button
        type="button"
        role="radio"
        aria-checked={value === ''}
        id={`${idPrefix}-unassigned`}
        onClick={() => onChange?.('')}
        className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg border text-left text-[13px] transition-all duration-150
          ${value === '' ? 'border-brandBlue bg-brandPale text-brandBlue font-semibold' : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300'}`}
      >
        <IconUserOff size={16} className="flex-shrink-0" /> Leave unassigned
      </button>
    </div>
  )
}

export default TechnicianPicker
