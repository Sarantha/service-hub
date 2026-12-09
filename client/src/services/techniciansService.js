import api from './api'

const BASE = '/technicians'

/** Technicians in the active branch scope, with live workload counts */
export const getTechnicians = () => api.get(BASE)

/** Per-technician performance for a date range ({ range, startDate, endDate }) */
export const getTechnicianStats = (params = {}) =>
  api.get(`${BASE}/stats`, { params: { tz: Intl.DateTimeFormat().resolvedOptions().timeZone, ...params } })

/** Assign, reassign or (technicianId = null) unassign a job card's technician */
export const assignTechnician = (jobId, technicianId) =>
  api.patch(`/jobcards/${jobId}/assign`, { technicianId })
