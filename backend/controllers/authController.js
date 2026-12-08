const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');

/**
 * POST /api/v1/auth/register
 * Registers a new user with role fixed to 'patient'.
 */
const register = async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body;

    if (!name || !email || !password || !phone) {
      return next(
        new ApiError(400, 'name, email, password, and phone are required')
      );
    }

    if (typeof password !== 'string' || password.length < 6) {
      return next(
        new ApiError(400, 'Password must be at least 6 characters long')
      );
    }

    if (typeof phone !== 'string' || !/^\d{10}$/.test(phone.trim())) {
      return next(new ApiError(400, 'Phone number must be exactly 10 digits'));
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return next(
        new ApiError(409, 'An account with this email already exists')
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // Always force role to 'patient', ignoring any client-supplied role.
    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password: hashedPassword,
      phone: phone.trim(),
      role: 'patient',
    });

    return res.status(201).json({
      success: true,
      message: 'User registered successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/v1/auth/login
 * Verifies credentials and returns a 1-hour JWT containing user id and role.
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return next(new ApiError(400, 'Email and password are required'));
    }

    if (!process.env.JWT_SECRET) {
      return next(new ApiError(500, 'JWT_SECRET is not configured'));
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail }).select(
      '+password'
    );

    if (!user) {
      return next(new ApiError(401, 'Invalid email or password'));
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return next(new ApiError(401, 'Invalid email or password'));
    }

    const token = jwt.sign(
      { id: user._id.toString(), role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    return res.status(200).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  register,
  login,
};
