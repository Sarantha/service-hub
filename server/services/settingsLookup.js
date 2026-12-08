const Settings = require('../models/Settings');
const Branch = require('../models/Branch');

const DEFAULT_VAT_RATE = 18;

/**
 * Resolve the Settings document that applies to a branch.
 *
 * The Settings page saves to the admin's own branch, or to the default
 * CMB-01 branch for a Super Admin with no branch (see settingsController).
 * A branch with no Settings of its own therefore falls back to CMB-01's, so
 * what the admin configured is what actually gets applied.
 */
async function findSettingsForBranch(branchId) {
  if (branchId) {
    const own = await Settings.findOne({ branchId }).lean();
    if (own) return own;
  }
  const defaultBranch = await Branch.findOne({ code: 'CMB-01' }).select('_id').lean();
  return defaultBranch ? Settings.findOne({ branchId: defaultBranch._id }).lean() : null;
}

/**
 * The VAT % to apply for a branch. A configured 0 is honoured — only a
 * missing value falls back to the default.
 */
async function getVatRateForBranch(branchId) {
  const settings = await findSettingsForBranch(branchId);
  const rate = settings?.vatRatePercentage;
  return Number.isFinite(rate) ? rate : DEFAULT_VAT_RATE;
}

module.exports = { findSettingsForBranch, getVatRateForBranch, DEFAULT_VAT_RATE };
