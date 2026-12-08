const mongoose = require('mongoose');
const Doctor = require('../models/Doctor');
const ApiError = require('../utils/ApiError');
const {
  appCache,
  CACHE_KEYS,
  DOCTORS_CACHE_TTL_SECONDS,
} = require('../utils/cache');

/**
 * GET /api/v1/doctors
 * Public endpoint returning all doctors with consultation fees (cached for 60s).
 */
const getAllDoctors = async (_req, res, next) => {
  try {
    const cached = appCache.get(CACHE_KEYS.ALL_DOCTORS);
    if (cached !== undefined) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json(cached);
    }

    const doctors = await Doctor.find().sort({ name: 1 }).lean();
    const payload = {
      success: true,
      count: doctors.length,
      doctors,
    };

    appCache.set(CACHE_KEYS.ALL_DOCTORS, payload, DOCTORS_CACHE_TTL_SECONDS);
    res.set('X-Cache', 'MISS');
    return res.status(200).json(payload);
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/v1/doctors/:id
 * Doctor role required. Toggles doctor's isAvailable flag and invalidates doctors cache.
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

    appCache.del(CACHE_KEYS.ALL_DOCTORS);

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
