const ApiError = require('../utils/ApiError');

/**
 * Restricts route access to users with one of the specified roles.
 */
const authorize = (...roles) => {
  return (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(
        new ApiError(403, 'Access denied: insufficient role permissions')
      );
    }
    return next();
  };
};

module.exports = authorize;
