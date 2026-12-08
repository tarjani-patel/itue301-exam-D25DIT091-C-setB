const mongoose = require('mongoose');
const Doctor = require('../models/Doctor');
const ApiError = require('../utils/ApiError');

/**
 * GET /api/v1/doctors
 * Public endpoint returning all doctors with consultation fees.
 */
const getAllDoctors = async (_req, res, next) => {
  try {
    const doctors = await Doctor.find().sort({ name: 1 });
    return res.status(200).json({
      success: true,
      count: doctors.length,
      doctors,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/v1/doctors/:id
 * Doctor role required. Toggles doctor's isAvailable flag.
 */
const toggleDoctorAvailability = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new ApiError(400, 'Invalid doctor ID'));
    }

    const doctor = await Doctor.findById(id);
    if (!doctor) {
      return next(new ApiError(404, 'Doctor not found'));
    }

    doctor.isAvailable = !doctor.isAvailable;
    await doctor.save();

    return res.status(200).json({
      success: true,
      message: 'Doctor availability updated',
      doctor,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getAllDoctors,
  toggleDoctorAvailability,
};
