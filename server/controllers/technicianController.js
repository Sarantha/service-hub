const TechnicianService = require('../services/technicianService');
const { resolveDateRange } = require('../utils/dateRange');

// The browser's IANA time zone (e.g. 'Asia/Colombo'); anything that isn't a
// zone Intl recognises falls back to UTC.
const safeTimezone = (tz) => {
  if (typeof tz !== 'string' || !tz || tz.length > 64) return 'UTC';
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return tz;
  } catch {
    return 'UTC';
  }
};

/**
 * GET /api/v1/technicians
 * Technicians in the caller's branch scope with their live workload.
 */
exports.listTechnicians = async (req, res, next) => {
  try {
    const technicians = await TechnicianService.listTechnicians(req.branchScope.filter);
    res.status(200).json({ success: true, message: 'Technicians retrieved successfully.', data: technicians });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/v1/technicians/stats?range=This Month|Last Month|This Year|Custom Range&startDate&endDate
 * Jobs completed per technician for the range, plus team totals.
 */
exports.getTechnicianStats = async (req, res, next) => {
  try {
    const range = resolveDateRange(req.query);
    const stats = await TechnicianService.getStats(req.branchScope.filter, range, safeTimezone(req.query.tz));
    res.status(200).json({ success: true, message: 'Technician performance compiled successfully.', data: stats });
  } catch (error) {
    next(error);
  }
};
