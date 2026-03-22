const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

// User model inline for serverless
const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please add a name'],
    trim: true,
    maxlength: [50, 'Name cannot be more than 50 characters']
  },
  email: {
    type: String,
    required: [true, 'Please add an email'],
    unique: true,
    lowercase: true,
    match: [
      /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
      'Please add a valid email'
    ]
  },
  password: {
    type: String,
    required: [true, 'Please add a password'],
    minlength: [6, 'Password must be at least 6 characters'],
    select: false
  },
  role: {
    type: String,
    enum: ['user', 'admin'],
    default: 'user'
  },
  isPremium: {
    type: Boolean,
    default: false
  },
  conversionCount: {
    type: Number,
    default: 0
  },
  lastConversionReset: {
    type: Date,
    default: Date.now
  },
  totalConversions: {
    type: Number,
    default: 0
  },
  lastLogin: {
    type: Date
  }
}, {
  timestamps: true
});

// Reset conversion count daily
userSchema.methods.resetConversionsIfNeeded = function() {
  const now = new Date();
  const lastReset = new Date(this.lastConversionReset);
  const timeDiff = now - lastReset;
  const daysDiff = Math.floor(timeDiff / (1000 * 60 * 60 * 24));

  if (daysDiff >= 1) {
    this.conversionCount = 0;
    this.lastConversionReset = now;
  }
};

// Get remaining conversions for today
userSchema.methods.getRemainingConversions = function() {
  this.resetConversionsIfNeeded();
  const limit = this.isPremium ?
    parseInt(process.env.PREMIUM_CONVERSIONS_LIMIT) || 1000 :
    parseInt(process.env.FREE_CONVERSIONS_LIMIT) || 10;
  return Math.max(0, limit - this.conversionCount);
};

const User = mongoose.model('User', userSchema);

// Auth middleware inline
const protect = async (req) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    throw new Error('Not authorized to access this route');
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);

    if (!user) {
      throw new Error('No user found with this token');
    }

    // Reset conversions if needed
    user.resetConversionsIfNeeded();
    await user.save();

    return user;
  } catch (err) {
    throw new Error('Not authorized to access this route');
  }
};

// Connect to database
const connectDB = async () => {
  if (mongoose.connections[0].readyState) return;
  await mongoose.connect(process.env.MONGODB_URI);
};

export default async function handler(req, res) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ success: false, message: 'Method not allowed' });
  }

  try {
    await connectDB();

    const user = await protect(req);

    res.json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isPremium: user.isPremium,
        conversionCount: user.conversionCount,
        remainingConversions: user.getRemainingConversions(),
        lastConversionReset: user.lastConversionReset,
        totalConversions: user.totalConversions,
        createdAt: user.createdAt,
        lastLogin: user.lastLogin
      }
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(401).json({
      success: false,
      message: error.message || 'Not authorized'
    });
  }
}