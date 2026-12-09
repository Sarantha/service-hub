const express = require('express');
const router = express.Router();
const technicianController = require('../controllers/technicianController');
const authGuard = require('../middleware/authGuard');
const roleGuard = require('../middleware/roleGuard');
const branchScope = require('../middleware/branchScope');

// Technician roster + workload for the assignment pickers, and the
// performance stats page. Super Admin and Service Advisor only — the people
// who hand out work; Technicians don't see each other's numbers.
router.get('/', authGuard, roleGuard(['Super Admin', 'Service Advisor']), branchScope, technicianController.listTechnicians);
router.get('/stats', authGuard, roleGuard(['Super Admin', 'Service Advisor']), branchScope, technicianController.getTechnicianStats);

module.exports = router;
