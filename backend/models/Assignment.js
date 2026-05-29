const mongoose = require('mongoose');

const assignmentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    classroom: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Classroom',
      required: true,
    },
    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    dueDate: {
      type: Date,
    },
    attachment: {
      originalName: {
        type: String,
        required: true,
      },
      publicId: {
        type: String,
        required: true,
      },
      url: {
        type: String,
        required: true,
      },
      mimeType: {
        type: String,
        required: true,
      },
      fileSize: {
        type: Number,
        required: true,
      },
      format: {
        type: String,
      },
      resourceType: {
        type: String,
      },
    },
    status: {
      type: String,
      enum: ['active', 'closed'],
      default: 'active',
    },
  },
  {
    timestamps: true,
  }
);

assignmentSchema.index({ classroom: 1, createdAt: -1 });
assignmentSchema.index({ teacher: 1, createdAt: -1 });

module.exports = mongoose.model('Assignment', assignmentSchema);