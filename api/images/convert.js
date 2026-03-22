const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const sharp = require('sharp');
const { put } = require('@vercel/blob');
const formidable = require('formidable');

// User model inline for serverless
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 50 },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true, minlength: 6, select: false },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  isPremium: { type: Boolean, default: false },
  conversionCount: { type: Number, default: 0 },
  lastConversionReset: { type: Date, default: Date.now },
  totalConversions: { type: Number, default: 0 },
  lastLogin: { type: Date }
}, { timestamps: true });

// Encrypt password
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) next();
  const bcrypt = require('bcryptjs');
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Sign JWT
userSchema.methods.getSignedJwtToken = function() {
  return jwt.sign({ id: this._id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE
  });
};

// Match password
userSchema.methods.matchPassword = async function(enteredPassword) {
  const bcrypt = require('bcryptjs');
  return await bcrypt.compare(enteredPassword, this.password);
};

// Reset conversions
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

// Get remaining conversions
userSchema.methods.getRemainingConversions = function() {
  this.resetConversionsIfNeeded();
  const limit = this.isPremium ?
    parseInt(process.env.PREMIUM_CONVERSIONS_LIMIT) || 1000 :
    parseInt(process.env.FREE_CONVERSIONS_LIMIT) || 10;
  return Math.max(0, limit - this.conversionCount);
};

const User = mongoose.model('User', userSchema);

// Conversion model inline
const conversionSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.ObjectId, ref: 'User', required: true },
  originalFilename: { type: String, required: true },
  originalFormat: { type: String, required: true },
  convertedFormat: { type: String, required: true },
  originalSize: { type: Number, required: true },
  convertedSize: { type: Number, required: true },
  quality: { type: Number, min: 1, max: 100, default: 80 },
  originalUrl: { type: String },
  convertedUrl: { type: String },
  processingTime: { type: Number, required: true },
  success: { type: Boolean, default: true },
  errorMessage: { type: String }
}, { timestamps: true });

const Conversion = mongoose.model('Conversion', conversionSchema);

// Auth middleware
const protect = async (req) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }
  if (!token) throw new Error('Not authorized');

  const decoded = jwt.verify(token, process.env.JWT_SECRET);
  const user = await User.findById(decoded.id);
  if (!user) throw new Error('No user found');

  user.resetConversionsIfNeeded();
  await user.save();
  return user;
};

// Check conversion limits
const checkConversionLimit = async (user) => {
  const remaining = user.getRemainingConversions();
  if (remaining <= 0) {
    throw new Error('Conversion limit exceeded');
  }
  return remaining;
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

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, message: 'Method not allowed' });
  }

  const startTime = Date.now();

  try {
    await connectDB();

    // Authenticate user
    const user = await protect(req);

    // Check limits
    await checkConversionLimit(user);

    // Parse form data using formidable
    const form = formidable({ multiples: false });

    const [fields, files] = await form.parse(req);
    const file = files.image?.[0];
    const format = fields.format?.[0];
    const quality = parseInt(fields.quality?.[0]) || 80;

    if (!file) {
      return res.status(400).json({ success: false, message: 'No image file provided' });
    }

    if (!['jpeg', 'png', 'webp', 'gif', 'bmp', 'tiff'].includes(format)) {
      return res.status(400).json({ success: false, message: 'Invalid output format' });
    }

    // Read file buffer
    const fs = require('fs');
    const buffer = fs.readFileSync(file.filepath);
    const originalSize = buffer.length;

    // Process with Sharp
    let sharpInstance = sharp(buffer);

    // Get metadata
    const metadata = await sharpInstance.metadata();

    // Apply format conversion
    switch (format.toLowerCase()) {
      case 'jpeg':
        sharpInstance = sharpInstance.jpeg({ quality });
        break;
      case 'png':
        sharpInstance = sharpInstance.png({ quality });
        break;
      case 'webp':
        sharpInstance = sharpInstance.webp({ quality });
        break;
      case 'gif':
        sharpInstance = sharpInstance.gif();
        break;
      case 'bmp':
        sharpInstance = sharpInstance.bmp();
        break;
      case 'tiff':
        sharpInstance = sharpInstance.tiff({ quality });
        break;
    }

    // Convert image
    const convertedBuffer = await sharpInstance.toBuffer();
    const convertedSize = convertedBuffer.length;

    // Upload to Vercel Blob storage
    const timestamp = Date.now();
    const randomId = Math.random().toString(36).substring(2, 15);

    const originalBlob = await put(`original-${timestamp}-${randomId}.${metadata.format}`, buffer, {
      access: 'public',
      contentType: file.mimetype
    });

    const convertedBlob = await put(`converted-${timestamp}-${randomId}.${format}`, convertedBuffer, {
      access: 'public',
      contentType: `image/${format}`
    });

    const processingTime = Date.now() - startTime;

    // Update user
    user.conversionCount += 1;
    user.totalConversions += 1;
    await user.save();

    // Save conversion record
    const conversion = await Conversion.create({
      user: user._id,
      originalFilename: file.originalFilename,
      originalFormat: metadata.format,
      convertedFormat: format,
      originalSize,
      convertedSize,
      quality,
      originalUrl: originalBlob.url,
      convertedUrl: convertedBlob.url,
      processingTime
    });

    res.json({
      success: true,
      message: 'Image converted successfully',
      data: {
        id: conversion._id,
        originalSize,
        convertedSize,
        processingTime,
        downloadUrl: convertedBlob.url,
        previewUrl: convertedBlob.url,
        remainingConversions: user.getRemainingConversions(),
        compressionRatio: ((originalSize - convertedSize) / originalSize * 100).toFixed(2)
      }
    });

  } catch (error) {
    console.error('Conversion error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Image conversion failed'
    });
  }
}