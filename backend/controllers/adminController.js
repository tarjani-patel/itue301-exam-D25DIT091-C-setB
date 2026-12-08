const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { APPOINTMENT_STATUSES } = require('../utils/constants');
const { appCache, CACHE_KEYS } = require('../utils/cache');

/**
 * GET /api/v1/admin/overview
 * Admin role required. Returns aggregate clinic metrics from MongoDB.
 */
const getAdminOverview = async (_req, res, next) => {
  try {
    const [
      totalDoctors,
      availableDoctors,
      totalPatients,
      totalAppointments,
      statusAggregation,
      recentAppointments,
    ] = await Promise.all([
      Doctor.countDocuments(),
      Doctor.countDocuments({ isAvailable: true }),
      User.countDocuments({ role: 'patient' }),
      Appointment.countDocuments(),
      Appointment.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Appointment.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .populate('patientId', 'name email phone')
        .populate('doctorId', 'name specialization'),
    ]);

    const statusCounts = APPOINTMENT_STATUSES.reduce((acc, status) => {
      acc[status] = 0;
      return acc;
    }, {});

    for (const row of statusAggregation) {
      if (row._id && Object.prototype.hasOwnProperty.call(statusCounts, row._id)) {
        statusCounts[row._id] = row.count;
      }
    }

    return res.status(200).json({
      success: true,
      summary: {
        totalDoctors,
        availableDoctors,
        unavailableDoctors: totalDoctors - availableDoctors,
        totalPatients,
        totalAppointments,
        statusCounts,
      },
      recentAppointments,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/v1/admin/doctors
 * Admin role required. Lists all doctors with linked user account info (excluding password).
 */
const getAdminDoctors = async (_req, res, next) => {
  try {
    const doctors = await Doctor.find()
      .sort({ name: 1 })
      .populate('userId', 'name email phone');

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
 * POST /api/v1/admin/doctors
 * Admin role required. Creates a new doctor profile.
 */
const createAdminDoctor = async (req, res, next) => {
  try {
    const { name, specialization, consultationFee, isAvailable } = req.body;

    if (!name || !specialization || consultationFee === undefined) {
      return next(
        new ApiError(
          400,
          'name, specialization, and consultationFee are required'
        )
      );
    }

    const doctor = await Doctor.create({
      name: String(name).trim(),
      specialization: String(specialization).trim(),
      consultationFee: Number(consultationFee),
      isAvailable: isAvailable !== undefined ? Boolean(isAvailable) : true,
    });

    appCache.del(CACHE_KEYS.ALL_DOCTORS);

    return res.status(201).json({
      success: true,
      message: 'Doctor created successfully',
      doctor,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/v1/admin/doctors/:id/availability
 * Admin role required. Toggles doctor availability.
 */
const toggleAdminDoctorAvailability = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new ApiError(400, 'Invalid doctor ID'));
    }

    const doctor = await Doctor.findById(id).populate(
      'userId',
      'name email phone'
    );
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

/**
 * PATCH /api/v1/admin/doctors/:id
 * Admin role required. Updates doctor profile details (name, specialization, consultationFee, isAvailable).
 */
const updateAdminDoctor = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, specialization, consultationFee, isAvailable } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new ApiError(400, 'Invalid doctor ID'));
    }

    const doctor = await Doctor.findById(id).populate(
      'userId',
      'name email phone'
    );
    if (!doctor) {
      return next(new ApiError(404, 'Doctor not found'));
    }

    if (name !== undefined) doctor.name = String(name).trim();
    if (specialization !== undefined) {
      doctor.specialization = String(specialization).trim();
    }
    if (consultationFee !== undefined) {
      doctor.consultationFee = Number(consultationFee);
    }
    if (isAvailable !== undefined) {
      doctor.isAvailable = Boolean(isAvailable);
    }

    await doctor.save();
    appCache.del(CACHE_KEYS.ALL_DOCTORS);

    return res.status(200).json({
      success: true,
      message: 'Doctor updated successfully',
      doctor,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/v1/admin/patients
 * Admin role required. Lists all registered patients (never exposes passwords) with booking counts.
 */
const getAdminPatients = async (_req, res, next) => {
  try {
    const [patients, bookingCounts] = await Promise.all([
      User.find({ role: 'patient' }).select('-password').sort({ createdAt: -1 }),
      Appointment.aggregate([
        { $group: { _id: '$patientId', count: { $sum: 1 } } },
      ]),
    ]);

    const countMap = new Map(
      bookingCounts.map((item) => [String(item._id), item.count])
    );

    const enrichedPatients = patients.map((patient) => ({
      id: patient._id,
      name: patient.name,
      email: patient.email,
      phone: patient.phone,
      role: patient.role,
      createdAt: patient.createdAt,
      appointmentCount: countMap.get(String(patient._id)) || 0,
    }));

    return res.status(200).json({
      success: true,
      count: enrichedPatients.length,
      patients: enrichedPatients,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/v1/admin/appointments
 * Admin role required. Lists all clinic appointments populated with patient and doctor details.
 */
const getAdminAppointments = async (_req, res, next) => {
  try {
    const appointments = await Appointment.find()
      .sort({ date: -1, timeSlot: 1 })
      .populate('patientId', 'name email phone')
      .populate('doctorId', 'name specialization consultationFee');

    return res.status(200).json({
      success: true,
      count: appointments.length,
      appointments,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getAdminOverview,
  getAdminDoctors,
  createAdminDoctor,
  updateAdminDoctor,
  toggleAdminDoctorAvailability,
  getAdminPatients,
  getAdminAppointments,
};
