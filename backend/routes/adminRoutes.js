const express = require('express');
const {
  getAdminOverview,
  getAdminDoctors,
  createAdminDoctor,
  updateAdminDoctor,
  toggleAdminDoctorAvailability,
  getAdminPatients,
  getAdminAppointments,
} = require('../controllers/adminController');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

const router = express.Router();

router.use(authGuard, authorize('admin'));

router.get('/overview', getAdminOverview);
router.get('/doctors', getAdminDoctors);
router.post('/doctors', createAdminDoctor);
router.patch('/doctors/:id', updateAdminDoctor);
router.patch('/doctors/:id/availability', toggleAdminDoctorAvailability);
router.get('/patients', getAdminPatients);
router.get('/appointments', getAdminAppointments);

module.exports = router;
