const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Protect routes - require authentication
exports.protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    // Set token from Bearer token in header
    token = req.headers.authorization.split(' ')[1];
  } else if (req.cookies.token) {
    // Set token from cookie
    token = req.cookies.token;
  }

  // Make sure token exists
  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized to access this route'
    });
  }

  try {
    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    req.user = await User.findById(decoded.id);

    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'No user found with this token'
      });
    }

    // Reset conversions if needed
    req.user.resetConversionsIfNeeded();
    await req.user.save();

    next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized to access this route'
    });
  }
};

// Grant access to specific roles
exports.authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `User role ${req.user.role} is not authorized to access this route`
      });
    }
    next();
  };
};

// Check conversion limits
exports.checkConversionLimit = async (req, res, next) => {
  try {
    const remaining = req.user.getRemainingConversions();

    if (remaining <= 0) {
      return res.status(429).json({
        success: false,
        message: 'Conversion limit exceeded. Please upgrade to premium or wait for daily reset.',
        remainingConversions: 0,
        resetTime: req.user.lastConversionReset
      });
    }

    req.remainingConversions = remaining;
    next();
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Error checking conversion limits'
    });
  }
};