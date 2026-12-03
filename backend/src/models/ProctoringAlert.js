import mongoose from 'mongoose';

const proctoringAlertSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    exam: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Exam',
      required: true,
    },
    eventType: {
      type: String,
      enum: ['NO_FACE', 'MULTIPLE_FACES'],
      required: true,
    },
    faceCount: {
      type: Number,
      required: true,
      min: 0,
    },
    severity: {
      type: String,
      enum: ['Low', 'Medium', 'High'],
      default: 'Medium',
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    reviewStatus: {
      type: String,
      enum: ['Needs Review', 'Reviewed - Cleared', 'Reviewed - Flagged'],
      default: 'Needs Review',
    },
    capturedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  { timestamps: true }
);

export const ProctoringAlert = mongoose.model('ProctoringAlert', proctoringAlertSchema);
