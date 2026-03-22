const express = require('express');
const multer = require('multer');
const sharp = require('sharp');
const path = require('path');
const fs = require('fs').promises;
const { body, validationResult } = require('express-validator');
const Conversion = require('../models/Conversion');
const { protect, checkConversionLimit } = require('../middleware/auth');

const router = express.Router();

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, '../uploads');
const originalsDir = path.join(uploadsDir, 'originals');
const convertedDir = path.join(uploadsDir, 'converted');

fs.mkdir(uploadsDir, { recursive: true }).catch(console.error);
fs.mkdir(originalsDir, { recursive: true }).catch(console.error);
fs.mkdir(convertedDir, { recursive: true }).catch(console.error);

// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024, // 10MB default
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = (process.env.ALLOWED_FILE_TYPES || 'image/jpeg,image/png,image/webp,image/gif,image/bmp,image/tiff').split(',');
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only images are allowed.'), false);
    }
  }
});

// @desc    Convert image
// @route   POST /api/images/convert
// @access  Private
router.post('/convert', [
  protect,
  checkConversionLimit,
  upload.single('image')
], [
  body('format')
    .isIn(['jpeg', 'png', 'webp', 'gif', 'bmp', 'tiff'])
    .withMessage('Invalid output format'),
  body('quality')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Quality must be between 1 and 100')
], async (req, res) => {
  const startTime = Date.now();

  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No image file provided'
      });
    }

    const { format, quality = 80 } = req.body;
    const user = req.user;

    // Generate unique filenames
    const timestamp = Date.now();
    const randomId = Math.random().toString(36).substring(2, 15);
    const originalFilename = `${timestamp}-${randomId}-original.${req.file.mimetype.split('/')[1]}`;
    const convertedFilename = `${timestamp}-${randomId}-converted.${format}`;

    const originalPath = path.join(originalsDir, originalFilename);
    const convertedPath = path.join(convertedDir, convertedFilename);

    // Save original file
    await fs.writeFile(originalPath, req.file.buffer);

    // Process image with Sharp
    let sharpInstance = sharp(req.file.buffer);

    // Get original image info
    const metadata = await sharpInstance.metadata();
    const originalSize = req.file.size;

    // Apply format-specific processing
    switch (format.toLowerCase()) {
      case 'jpeg':
      case 'jpg':
        sharpInstance = sharpInstance.jpeg({ quality: parseInt(quality) });
        break;
      case 'png':
        sharpInstance = sharpInstance.png({ quality: parseInt(quality) });
        break;
      case 'webp':
        sharpInstance = sharpInstance.webp({ quality: parseInt(quality) });
        break;
      case 'gif':
        sharpInstance = sharpInstance.gif();
        break;
      case 'bmp':
        sharpInstance = sharpInstance.bmp();
        break;
      case 'tiff':
        sharpInstance = sharpInstance.tiff({ quality: parseInt(quality) });
        break;
      default:
        return res.status(400).json({
          success: false,
          message: 'Unsupported format'
        });
    }

    // Convert and save
    const convertedBuffer = await sharpInstance.toBuffer();
    await fs.writeFile(convertedPath, convertedBuffer);

    const convertedSize = convertedBuffer.length;
    const processingTime = Date.now() - startTime;

    // Update user conversion count
    user.conversionCount += 1;
    user.totalConversions += 1;
    await user.save();

    // Save conversion record
    const conversion = await Conversion.create({
      user: user._id,
      originalFilename: req.file.originalname,
      originalFormat: metadata.format,
      convertedFormat: format,
      originalSize,
      convertedSize,
      quality: parseInt(quality),
      originalPath: `/uploads/originals/${originalFilename}`,
      convertedPath: `/uploads/converted/${convertedFilename}`,
      ipAddress: req.ip,
      userAgent: req.get('User-Agent'),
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
        downloadUrl: `/api/images/download/${convertedFilename}`,
        previewUrl: `/uploads/converted/${convertedFilename}`,
        remainingConversions: user.getRemainingConversions(),
        compressionRatio: ((originalSize - convertedSize) / originalSize * 100).toFixed(2)
      }
    });

  } catch (error) {
    console.error('Conversion error:', error);

    // Log failed conversion
    try {
      await Conversion.create({
        user: req.user._id,
        originalFilename: req.file?.originalname || 'unknown',
        originalFormat: 'unknown',
        convertedFormat: req.body.format || 'unknown',
        originalSize: req.file?.size || 0,
        convertedSize: 0,
        quality: parseInt(req.body.quality) || 80,
        originalPath: '',
        convertedPath: '',
        ipAddress: req.ip,
        userAgent: req.get('User-Agent'),
        processingTime: Date.now() - startTime,
        success: false,
        errorMessage: error.message
      });
    } catch (logError) {
      console.error('Error logging failed conversion:', logError);
    }

    res.status(500).json({
      success: false,
      message: 'Image conversion failed',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @desc    Download converted image
// @route   GET /api/images/download/:filename
// @access  Private
router.get('/download/:filename', protect, async (req, res) => {
  try {
    const filename = req.params.filename;
    const filePath = path.join(convertedDir, filename);

    // Check if file exists
    try {
      await fs.access(filePath);
    } catch {
      return res.status(404).json({
        success: false,
        message: 'File not found'
      });
    }

    // Find conversion record to verify ownership
    const conversion = await Conversion.findOne({
      convertedPath: `/uploads/converted/${filename}`,
      user: req.user._id
    });

    if (!conversion) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Set headers for download
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${conversion.originalFilename.replace(/\.[^/.]+$/, '')}-converted.${conversion.convertedFormat}"`);

    // Stream file
    const fileStream = require('fs').createReadStream(filePath);
    fileStream.pipe(res);

  } catch (error) {
    console.error('Download error:', error);
    res.status(500).json({
      success: false,
      message: 'Download failed'
    });
  }
});

// @desc    Get user's conversion history
// @route   GET /api/images/history
// @access  Private
router.get('/history', protect, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const conversions = await Conversion.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .select('-__v');

    const total = await Conversion.countDocuments({ user: req.user._id });

    res.json({
      success: true,
      data: conversions,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('History error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch conversion history'
    });
  }
});

// @desc    Delete conversion and files
// @route   DELETE /api/images/:id
// @access  Private
router.delete('/:id', protect, async (req, res) => {
  try {
    const conversion = await Conversion.findOne({
      _id: req.params.id,
      user: req.user._id
    });

    if (!conversion) {
      return res.status(404).json({
        success: false,
        message: 'Conversion not found'
      });
    }

    // Delete files
    try {
      const originalPath = path.join(__dirname, '..', conversion.originalPath);
      const convertedPath = path.join(__dirname, '..', conversion.convertedPath);

      await fs.unlink(originalPath).catch(() => {});
      await fs.unlink(convertedPath).catch(() => {});
    } catch (fileError) {
      console.error('File deletion error:', fileError);
    }

    // Delete record
    await Conversion.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Conversion deleted successfully'
    });
  } catch (error) {
    console.error('Delete error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete conversion'
    });
  }
});

module.exports = router;