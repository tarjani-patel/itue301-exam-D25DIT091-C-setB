const express = require('express');
const {
  getAllDoctors,
  toggleDoctorAvailability,
} = require('../controllers/doctorController');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

const router = express.Router();

router.get('/', getAllDoctors);
router.patch('/:id', authGuard, authorize('doctor'), toggleDoctorAvailability);

module.exports = router;
