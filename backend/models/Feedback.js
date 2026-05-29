const mongoose = require('mongoose');

const feedbackSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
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
    pdfUrl: {
      type: String,
    },
    pdfName: {
      type: String,
    },
    feedbackText: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

feedbackSchema.index({ classroom: 1, student: 1, createdAt: -1 });
feedbackSchema.index({ student: 1, createdAt: -1 });

module.exports = mongoose.model('Feedback', feedbackSchema);
