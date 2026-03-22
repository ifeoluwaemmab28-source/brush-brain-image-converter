const mongoose = require('mongoose');

const conversionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.ObjectId,
    ref: 'User',
    required: true
  },
  originalFilename: {
    type: String,
    required: true
  },
  originalFormat: {
    type: String,
    required: true,
    enum: ['jpeg', 'jpg', 'png', 'webp', 'gif', 'bmp', 'tiff', 'svg']
  },
  convertedFormat: {
    type: String,
    required: true,
    enum: ['jpeg', 'jpg', 'png', 'webp', 'gif', 'bmp', 'tiff']
  },
  originalSize: {
    type: Number, // in bytes
    required: true
  },
  convertedSize: {
    type: Number, // in bytes
    required: true
  },
  quality: {
    type: Number,
    min: 1,
    max: 100,
    default: 80
  },
  originalPath: {
    type: String,
    required: true
  },
  convertedPath: {
    type: String,
    required: true
  },
  ipAddress: {
    type: String
  },
  userAgent: {
    type: String
  },
  processingTime: {
    type: Number, // in milliseconds
    required: true
  },
  success: {
    type: Boolean,
    default: true
  },
  errorMessage: {
    type: String
  }
}, {
  timestamps: true
});

// Index for better query performance
conversionSchema.index({ user: 1, createdAt: -1 });
conversionSchema.index({ createdAt: -1 });

// Static method to get user's conversion stats
conversionSchema.statics.getUserStats = async function(userId) {
  const stats = await this.aggregate([
    { $match: { user: mongoose.Types.ObjectId(userId) } },
    {
      $group: {
        _id: null,
        totalConversions: { $sum: 1 },
        successfulConversions: {
          $sum: { $cond: ['$success', 1, 0] }
        },
        totalOriginalSize: { $sum: '$originalSize' },
        totalConvertedSize: { $sum: '$convertedSize' },
        averageProcessingTime: { $avg: '$processingTime' },
        lastConversion: { $max: '$createdAt' }
      }
    }
  ]);

  return stats[0] || {
    totalConversions: 0,
    successfulConversions: 0,
    totalOriginalSize: 0,
    totalConvertedSize: 0,
    averageProcessingTime: 0,
    lastConversion: null
  };
};

module.exports = mongoose.model('Conversion', conversionSchema);