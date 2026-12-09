import { useCallback, useEffect, useState } from 'react'
import { getTechnicians } from '../services/techniciansService'
import { useAuth } from '../context/AuthContext'

/**
 * Technicians in the active branch scope with their live workload. Reloads
 * when the Super Admin switches branch. Skipped for roles that can't list
 * technicians (the API is Super Admin / Service Advisor only).
 */
export const useTechnicians = ({ enabled = true } = {}) => {
  const { user, activeBranchId } = useAuth()
  const allowed = enabled && (user?.role === 'Super Admin' || user?.role === 'Service Advisor')
  const [state, setState] = useState({ technicians: [], loading: allowed, error: '' })

  const load = useCallback(async () => {
    if (!allowed) return
    setState((s) => ({ ...s, loading: true, error: '' }))
    try {
      const res = await getTechnicians()
      const list = res.data?.data ?? res.data ?? []
      setState({ technicians: Array.isArray(list) ? list : [], loading: false, error: '' })
    } catch (err) {
      setState({ technicians: [], loading: false, error: err.message || 'Could not load technicians.' })
    }
  }, [allowed])

  useEffect(() => {
    // Fetch-on-mount (and on branch switch); setState happens after the await.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load()
  }, [load, activeBranchId])

  return { ...state, allowed, reload: load }
}

export default useTechnicians
