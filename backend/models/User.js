const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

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
    select: false // Don't include password in queries by default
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
  createdAt: {
    type: Date,
    default: Date.now
  },
  lastLogin: {
    type: Date
  }
}, {
  timestamps: true
});

// Encrypt password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) {
    next();
  }

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Sign JWT and return
userSchema.methods.getSignedJwtToken = function() {
  return jwt.sign({ id: this._id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE
  });
};

// Match user entered password to hashed password in database
userSchema.methods.matchPassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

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

module.exports = mongoose.model('User', userSchema);