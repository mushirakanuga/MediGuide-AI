/**
 * MediGuide AI — Feedback Controller
 *
 * Handles creation and administration of user feedback,
 * ratings, and platform improvement suggestions.
 */

import Feedback from '../models/Feedback.js';

/**
 * POST /api/feedback
 * Public or Authenticated endpoint to submit feedback.
 */
export const createFeedback = async (req, res) => {
  try {
    const { rating, message, category, name, email, context } = req.body;

    if (!rating || Number(rating) < 1 || Number(rating) > 5) {
      return res.status(400).json({
        status: 'error',
        message: 'Please provide a valid rating between 1 and 5 stars.',
      });
    }

    if (!message || typeof message !== 'string' || message.trim().length < 3) {
      return res.status(400).json({
        status: 'error',
        message: 'Feedback message must be at least 3 characters long.',
      });
    }

    // Sanitize values
    const newFeedback = new Feedback({
      userId: req.user?.userId || null,
      name: name?.trim() || (req.user ? 'Verified User' : 'Anonymous User'),
      email: email?.trim() || '',
      category: category || 'general',
      rating: Number(rating),
      message: message.trim(),
      context: context?.trim() || '',
    });

    const saved = await newFeedback.save();

    return res.status(201).json({
      status: 'success',
      message: 'Thank you for your feedback! Your insights help us improve MediGuide AI.',
      feedback: {
        id: saved._id,
        category: saved.category,
        rating: saved.rating,
        createdAt: saved.createdAt,
      },
    });
  } catch (error) {
    console.error('Error submitting feedback:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Failed to record feedback. Please try again in a few moments.',
      details: error.message,
    });
  }
};

/**
 * GET /api/feedback
 * Admin-only: retrieve list of all submitted feedback with summary statistics.
 */
export const getAllFeedback = async (req, res) => {
  try {
    const { category, rating, limit = 50, page = 1 } = req.query;

    const query = {};
    if (category && category !== 'all') {
      query.category = category;
    }
    if (rating && !isNaN(Number(rating))) {
      query.rating = Number(rating);
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [feedbacks, total] = await Promise.all([
      Feedback.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .populate('userId', 'name email role')
        .lean(),
      Feedback.countDocuments(query),
    ]);

    // Calculate metrics
    const stats = await Feedback.aggregate([
      {
        $group: {
          _id: null,
          avgRating: { $avg: '$rating' },
          totalCount: { $sum: 1 },
        },
      },
    ]);

    return res.status(200).json({
      status: 'success',
      data: {
        feedbacks,
        pagination: {
          total,
          page: Number(page),
          pages: Math.ceil(total / Number(limit)),
        },
        metrics: {
          averageRating: stats[0]?.avgRating ? Number(stats[0].avgRating.toFixed(2)) : 0,
          totalSubmissions: stats[0]?.totalCount || total,
        },
      },
    });
  } catch (error) {
    console.error('Error retrieving feedback:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Could not fetch feedback records.',
      details: error.message,
    });
  }
};

/**
 * DELETE /api/feedback/:id
 * Admin-only: remove a feedback record.
 */
export const deleteFeedback = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await Feedback.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({
        status: 'error',
        message: 'Feedback record not found.',
      });
    }
    return res.status(200).json({
      status: 'success',
      message: 'Feedback record permanently removed.',
    });
  } catch (error) {
    console.error('Error deleting feedback:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Failed to delete feedback record.',
      details: error.message,
    });
  }
};

