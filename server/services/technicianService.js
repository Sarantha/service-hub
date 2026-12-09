const mongoose = require('mongoose');
const User = require('../models/User');
const JobCard = require('../models/JobCard');

const ACTIVE_STATUSES = ['Open', 'In Progress', 'Awaiting Parts'];
const DONE_STATUSES = ['Completed', 'Delivered'];

const round1 = (n) => (Number.isFinite(n) ? Math.round(n * 10) / 10 : null);

// Job card filters use the same { branchId } fragment as branchScope. The
// fragment can carry a plain string id (from the token), which an aggregate
// $match does not cast — normalise it to an ObjectId first.
const castBranchFilter = (branchFilter = {}) => {
  if (!branchFilter.branchId) return {};
  const id = branchFilter.branchId;
  return { branchId: id instanceof mongoose.Types.ObjectId ? id : new mongoose.Types.ObjectId(String(id)) };
};

class TechnicianService {
  /**
   * Technicians in scope (non-deleted, suspended included and flagged) with
   * their live workload — used by the assignment pickers. All counts are
   * computed here, never in the browser (Guardrail #2).
   */
  static async listTechnicians(branchFilter = {}) {
    const scope = castBranchFilter(branchFilter);
    const technicians = await User.find({ role: 'Technician', isDeleted: false, ...scope })
      .select('name email status branchId')
      .populate('branchId', 'branchName code')
      .sort({ name: 1 })
      .lean();

    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const workload = await JobCard.aggregate([
      { $match: { isDeleted: false, assignedTechnicianId: { $in: technicians.map((t) => t._id) } } },
      {
        $group: {
          _id: '$assignedTechnicianId',
          activeJobs: { $sum: { $cond: [{ $in: ['$status', ACTIVE_STATUSES] }, 1, 0] } },
          awaitingParts: { $sum: { $cond: [{ $eq: ['$status', 'Awaiting Parts'] }, 1, 0] } },
          completedThisMonth: {
            $sum: {
              $cond: [{ $and: [{ $in: ['$status', DONE_STATUSES] }, { $gte: ['$completedAt', monthStart] }] }, 1, 0]
            }
          }
        }
      }
    ]);
    const byId = new Map(workload.map((w) => [String(w._id), w]));
    const busiest = Math.max(1, ...workload.map((w) => w.activeJobs));

    return technicians.map((t) => {
      const w = byId.get(String(t._id)) || {};
      const activeJobs = w.activeJobs || 0;
      return {
        _id: t._id,
        name: t.name,
        email: t.email,
        status: t.status,
        branch: t.branchId ? { _id: t.branchId._id, name: t.branchId.branchName, code: t.branchId.code } : null,
        activeJobs,
        awaitingParts: w.awaitingParts || 0,
        completedThisMonth: w.completedThisMonth || 0,
        // Relative to the busiest technician in scope, for the load bar.
        loadPct: Math.round((activeJobs / busiest) * 100)
      };
    });
  }

  /**
   * Per-technician performance for a date range: jobs completed in the
   * range (a job counts on the day it reached Completed), average
   * turnaround (work started → completed), plus live workload. Also team
   * totals, a completion trend and the number of open jobs nobody has
   * picked up yet.
   */
  static async getStats(branchFilter = {}, { gte, lte, label, granularity }, timezone = 'UTC') {
    const scope = castBranchFilter(branchFilter);
    const technicians = await User.find({ role: 'Technician', isDeleted: false, ...scope })
      .select('name status branchId')
      .populate('branchId', 'branchName code')
      .sort({ name: 1 })
      .lean();

    const completedInRange = {
      ...scope,
      isDeleted: false,
      status: { $in: DONE_STATUSES },
      assignedTechnicianId: { $ne: null },
      completedAt: { $gte: gte, $lte: lte }
    };
    const turnaroundHours = {
      $divide: [{ $subtract: ['$completedAt', { $ifNull: ['$inProgressAt', '$openedAt'] }] }, 3600000]
    };
    const bucketFormat = granularity === 'month' ? '%Y-%m' : granularity === 'week' ? '%G-W%V' : '%Y-%m-%d';

    const [perTech, live, trend, unassigned, serviceMix] = await Promise.all([
      JobCard.aggregate([
        { $match: completedInRange },
        {
          $group: {
            _id: '$assignedTechnicianId',
            completedJobs: { $sum: 1 },
            urgentCompleted: { $sum: { $cond: [{ $eq: ['$priority', 'Urgent'] }, 1, 0] } },
            avgTurnaroundHours: { $avg: turnaroundHours },
            lastCompletedAt: { $max: '$completedAt' }
          }
        }
      ]),
      JobCard.aggregate([
        { $match: { ...scope, isDeleted: false, status: { $in: ACTIVE_STATUSES }, assignedTechnicianId: { $ne: null } } },
        {
          $group: {
            _id: '$assignedTechnicianId',
            activeJobs: { $sum: 1 },
            awaitingParts: { $sum: { $cond: [{ $eq: ['$status', 'Awaiting Parts'] }, 1, 0] } }
          }
        }
      ]),
      JobCard.aggregate([
        { $match: completedInRange },
        // Bucket in the viewer's time zone, so a job finished just after
        // midnight local time lands on the right day.
        { $group: { _id: { $dateToString: { format: bucketFormat, date: '$completedAt', timezone } }, completed: { $sum: 1 } } },
        { $sort: { _id: 1 } }
      ]),
      JobCard.countDocuments({ ...scope, isDeleted: false, status: { $in: ACTIVE_STATUSES }, assignedTechnicianId: null }),
      JobCard.aggregate([
        { $match: completedInRange },
        { $group: { _id: { tech: '$assignedTechnicianId', type: '$serviceType' }, n: { $sum: 1 } } },
        { $sort: { n: -1 } }
      ])
    ]);

    const done = new Map(perTech.map((r) => [String(r._id), r]));
    const now = new Map(live.map((r) => [String(r._id), r]));
    const topType = new Map();
    for (const row of serviceMix) {
      const key = String(row._id.tech);
      if (!topType.has(key)) topType.set(key, row._id.type);
    }

    const teamCompleted = perTech.reduce((sum, r) => sum + r.completedJobs, 0);
    const turnaroundSum = perTech.reduce((sum, r) => sum + (r.avgTurnaroundHours || 0) * r.completedJobs, 0);

    const rows = technicians.map((t) => {
      const key = String(t._id);
      const d = done.get(key) || {};
      const l = now.get(key) || {};
      const completedJobs = d.completedJobs || 0;
      return {
        _id: t._id,
        name: t.name,
        status: t.status,
        branch: t.branchId ? { name: t.branchId.branchName, code: t.branchId.code } : null,
        completedJobs,
        urgentCompleted: d.urgentCompleted || 0,
        sharePct: teamCompleted > 0 ? Math.round((completedJobs / teamCompleted) * 100) : 0,
        avgTurnaroundHours: round1(d.avgTurnaroundHours),
        lastCompletedAt: d.lastCompletedAt || null,
        topServiceType: topType.get(key) || null,
        activeJobs: l.activeJobs || 0,
        awaitingParts: l.awaitingParts || 0
      };
    }).sort((a, b) => b.completedJobs - a.completedJobs || a.name.localeCompare(b.name));

    rows.forEach((r, i) => { r.rank = r.completedJobs > 0 ? i + 1 : null; });
    const top = rows[0] && rows[0].completedJobs > 0 ? { name: rows[0].name, completedJobs: rows[0].completedJobs } : null;

    return {
      range: { from: gte, to: lte, label, granularity },
      team: {
        technicianCount: technicians.length,
        completedJobs: teamCompleted,
        avgTurnaroundHours: teamCompleted > 0 ? round1(turnaroundSum / teamCompleted) : null,
        activeJobs: live.reduce((sum, r) => sum + r.activeJobs, 0),
        awaitingParts: live.reduce((sum, r) => sum + r.awaitingParts, 0),
        unassignedOpenJobs: unassigned,
        topPerformer: top
      },
      technicians: rows,
      trend: trend.map((b) => ({ bucket: b._id, completed: b.completed }))
    };
  }
}

module.exports = TechnicianService;
