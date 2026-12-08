const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');
const { ALLOWED_TIME_SLOTS, VISIT_TYPES } = require('../utils/constants');

/**
 * Normalizes a date string/value to UTC midnight and rejects invalid or past dates.
 */
const parseAndNormalizeDate = (rawDate) => {
  if (!rawDate) {
    return { error: 'Appointment date is required' };
  }

  const dateValue =
    typeof rawDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(rawDate.trim())
      ? new Date(`${rawDate.trim()}T00:00:00.000Z`)
      : new Date(rawDate);

  if (Number.isNaN(dateValue.getTime())) {
    return { error: 'Appointment date must be a valid date' };
  }

  const normalizedDate = new Date(
    Date.UTC(
      dateValue.getUTCFullYear(),
      dateValue.getUTCMonth(),
      dateValue.getUTCDate()
    )
  );

  const now = new Date();
  const todayUTC = new Date(
    Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  );

  if (normalizedDate < todayUTC) {
    return { error: 'Appointment date cannot be in the past' };
  }

  return { normalizedDate };
};

/**
 * Validates appointment creation payload before any database calls.
 */
const validateAppointment = (req, _res, next) => {
  const { doctorId, date, timeSlot, visitType } = req.body;
  const errors = [];

  if (!doctorId || !mongoose.Types.ObjectId.isValid(doctorId)) {
    errors.push('A valid doctorId ObjectId is required');
  }

  const { normalizedDate, error: dateError } = parseAndNormalizeDate(date);
  if (dateError) {
    errors.push(dateError);
  }

  if (!timeSlot || !ALLOWED_TIME_SLOTS.includes(timeSlot)) {
    errors.push(
      `timeSlot is required and must be one of: ${ALLOWED_TIME_SLOTS.join(', ')}`
    );
  }

  if (visitType !== undefined && !VISIT_TYPES.includes(visitType)) {
    errors.push(`visitType must be one of: ${VISIT_TYPES.join(', ')}`);
  }

  if (errors.length > 0) {
    return next(new ApiError(400, 'Invalid appointment input', errors));
  }

  req.validatedAppointment = {
    doctorId,
    date: normalizedDate,
    timeSlot,
    visitType: visitType || 'in-person',
  };

  return next();
};

module.exports = validateAppointment;
