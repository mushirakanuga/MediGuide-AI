/**
 * MediGuide AI — Feedback Model
 *
 * Stores patient and visitor feedback, ratings, and issue reports.
 * Used for platform quality monitoring, 3D visualization feedback,
 * and AI medical literacy accuracy evaluation.
 */

import mongoose from 'mongoose';

const FeedbackSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    name: {
      type: String,
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
      default: 'Anonymous User',
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: [150, 'Email cannot exceed 150 characters'],
      default: '',
    },
    category: {
      type: String,
      enum: [
        'general',
        '3d_anatomy',
        'spine_scan',
        'report_analysis',
        'ai_accuracy',
        'feature_request',
        'bug_report',
      ],
      default: 'general',
    },
    rating: {
      type: Number,
      min: [1, 'Rating must be at least 1 star'],
      max: [5, 'Rating cannot exceed 5 stars'],
      required: [true, 'Please provide an overall rating from 1 to 5'],
    },
    message: {
      type: String,
      required: [true, 'Feedback message is required'],
      trim: true,
      minlength: [3, 'Feedback message must be at least 3 characters'],
      maxlength: [3000, 'Feedback message cannot exceed 3000 characters'],
    },
    context: {
      type: String,
      trim: true,
      maxlength: [300, 'Context cannot exceed 300 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: ['new', 'reviewed', 'resolved'],
      default: 'new',
    },
  },
  {
    timestamps: true,
  }
);

export const Feedback = mongoose.models.Feedback || mongoose.model('Feedback', FeedbackSchema);
export default Feedback;

