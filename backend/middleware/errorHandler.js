const ApiError = require('../utils/ApiError');

/**
 * Handles requests to undefined routes with a structured 404 error.
 */
const notFound = (req, _res, next) => {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};

/**
 * Global Express error-handling middleware returning structured JSON responses.
 */
const errorHandler = (err, _req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let errors = err.errors || undefined;

  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation failed';
    errors = Object.values(err.errors).map((item) => item.message);
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  } else if (err.code === 11000) {
    statusCode = 409;
    const duplicateFields = Object.keys(err.keyPattern || err.keyValue || {});
    if (duplicateFields.includes('email')) {
      message = 'An account with this email already exists';
    } else if (
      duplicateFields.includes('doctorId') &&
      duplicateFields.includes('date') &&
      duplicateFields.includes('timeSlot')
    ) {
      message = 'This time slot is already booked for the selected doctor and date';
    } else {
      message = `Duplicate value for ${duplicateFields.join(', ') || 'unique field'}`;
    }
  } else if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Authentication token has expired';
  }

  const responseBody = {
    success: false,
    message,
  };

  if (errors) {
    responseBody.errors = errors;
  }

  res.status(statusCode).json(responseBody);
};

module.exports = {
  notFound,
  errorHandler,
};
