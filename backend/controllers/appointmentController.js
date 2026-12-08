const crypto = require('crypto');
const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const ApiError = require('../utils/ApiError');
const { ALLOWED_STATUS_TRANSITIONS } = require('../utils/constants');

/**
 * Generates a unique appointment number.
 */
const generateAppointmentNo = () => {
  const randomSuffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `MS-${Date.now()}-${randomSuffix}`;
};

/**
 * POST /api/v1/appointments
 * Patient role required. Books an appointment with server-side fee calculation.
 */
const createAppointment = async (req, res, next) => {
  try {
    const { doctorId, date, timeSlot, visitType } = req.validatedAppointment;

    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return next(new ApiError(404, 'Doctor not found'));
    }

    if (!doctor.isAvailable) {
      return next(
        new ApiError(400, 'Selected doctor is currently unavailable')
      );
    }

    const existingBooking = await Appointment.findOne({
      doctorId,
      date,
      timeSlot,
      status: { $ne: 'cancelled' },
    });

    if (existingBooking) {
      return next(
        new ApiError(
          409,
          'This time slot is already booked for the selected doctor and date'
        )
      );
    }

    // Calculate fee strictly on server; ignore any client-supplied fee.
    const calculatedFee =
      visitType === 'video'
        ? Math.round(doctor.consultationFee * 0.8)
        : doctor.consultationFee;

    const appointment = await Appointment.create({
      appointmentNo: generateAppointmentNo(),
      patientId: req.user.id,
      doctorId,
      date,
      timeSlot,
      visitType,
      fee: calculatedFee,
      status: 'booked',
    });

    return res.status(201).json({
      success: true,
      message: 'Appointment booked successfully',
      appointment,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/v1/appointments/my
 * Patient role required. Returns authenticated patient's appointments sorted newest first.
 */
const getMyAppointments = async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .sort({ date: -1, createdAt: -1 })
      .populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      count: appointments.length,
      appointments,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/v1/appointments/doctor
 * Doctor role required. Returns appointments belonging strictly to the authenticated doctor's profile.
 */
const getDoctorAppointments = async (req, res, next) => {
  try {
    const doctor = await Doctor.findOne({ userId: req.user.id });
    if (!doctor) {
      return next(
        new ApiError(
          404,
          'No doctor profile is linked to the authenticated doctor account'
        )
      );
    }

    const appointments = await Appointment.find({ doctorId: doctor._id })
      .sort({ date: 1, timeSlot: 1 })
      .populate('patientId', 'name email phone');

    return res.status(200).json({
      success: true,
      count: appointments.length,
      doctor: {
        id: doctor._id,
        name: doctor.name,
        specialization: doctor.specialization,
      },
      appointments,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/v1/appointments/:id/cancel
 * Patient role required. Allows owner to cancel a 'booked' appointment.
 */
const cancelAppointment = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new ApiError(400, 'Invalid appointment ID'));
    }

    const appointment = await Appointment.findById(id);
    if (!appointment) {
      return next(new ApiError(404, 'Appointment not found'));
    }

    if (appointment.patientId.toString() !== req.user.id) {
      return next(
        new ApiError(403, 'You are not authorized to cancel this appointment')
      );
    }

    if (appointment.status !== 'booked') {
      return next(
        new ApiError(
          400,
          `Cannot cancel appointment in '${appointment.status}' state. Only 'booked' appointments can be cancelled`
        )
      );
    }

    appointment.status = 'cancelled';
    await appointment.save();

    return res.status(200).json({
      success: true,
      message: 'Appointment cancelled successfully',
      appointment,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/v1/appointments/:id/status
 * Doctor role required. Enforces sequential forward transitions:
 * booked -> checked-in -> in-consultation -> completed.
 */
const updateAppointmentStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status: nextStatus } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new ApiError(400, 'Invalid appointment ID'));
    }

    if (!nextStatus) {
      return next(new ApiError(400, 'Target status is required'));
    }

    const appointment = await Appointment.findById(id);
    if (!appointment) {
      return next(new ApiError(404, 'Appointment not found'));
    }

    const doctor = await Doctor.findOne({ userId: req.user.id });
    if (doctor && appointment.doctorId.toString() !== doctor._id.toString()) {
      return next(
        new ApiError(
          403,
          'You are not authorized to update appointments for another doctor'
        )
      );
    }

    const expectedNextStatus = ALLOWED_STATUS_TRANSITIONS[appointment.status];
    if (!expectedNextStatus || nextStatus !== expectedNextStatus) {
      return next(
        new ApiError(
          400,
          `Invalid status transition from '${appointment.status}' to '${nextStatus}'`
        )
      );
    }

    appointment.status = nextStatus;
    await appointment.save();

    return res.status(200).json({
      success: true,
      message: 'Appointment status updated successfully',
      appointment,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createAppointment,
  getMyAppointments,
  getDoctorAppointments,
  cancelAppointment,
  updateAppointmentStatus,
};
