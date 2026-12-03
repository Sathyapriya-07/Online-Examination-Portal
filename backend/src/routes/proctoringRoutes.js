import express from 'express';
import { body, param } from 'express-validator';
import { ProctoringAlert } from '../models/ProctoringAlert.js';
import { User } from '../models/User.js';
import { Exam } from '../models/Exam.js';
import { protect, requireRole } from '../middleware/auth.js';
import { handleValidation } from '../middleware/validate.js';

const router = express.Router();

function requireProctorService(req, res, next) {
  const secret = process.env.PROCTOR_SERVICE_SECRET;
  const provided = req.headers['x-proctor-key'];
  if (!secret || provided !== secret) {
    return res.status(401).json({ message: 'Unauthorized proctoring service key.' });
  }
  return next();
}

function serializeAlert(alert) {
  return {
    id: alert._id,
    studentId: alert.student?._id || alert.student,
    studentName: alert.student?.fullName || 'Unknown Student',
    studentEmail: alert.student?.email || '',
    rollNumber: alert.student?.rollNumber || '',
    examId: alert.exam?._id || alert.exam,
    examTitle: alert.exam?.title || 'Unknown Exam',
    eventType: alert.eventType,
    faceCount: alert.faceCount,
    severity: alert.severity,
    message: alert.message,
    reviewStatus: alert.reviewStatus,
    capturedAt: alert.capturedAt,
  };
}

// POST /api/proctoring/alerts - Receive timestamped alert from Python OpenCV service
router.post(
  '/alerts',
  requireProctorService,
  [
    body('studentId').isMongoId().withMessage('Valid studentId is required'),
    body('examId').isMongoId().withMessage('Valid examId is required'),
    body('eventType')
      .isIn(['NO_FACE', 'MULTIPLE_FACES'])
      .withMessage('eventType must be NO_FACE or MULTIPLE_FACES'),
    body('faceCount').isInt({ min: 0 }).withMessage('faceCount must be >= 0'),
    body('severity').optional().isIn(['Low', 'Medium', 'High']).withMessage('Invalid severity'),
    body('message').trim().notEmpty().withMessage('Alert message is required'),
    body('capturedAt').optional().isISO8601().withMessage('capturedAt must be ISO-8601 timestamp'),
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const { studentId, examId, eventType, faceCount, severity, message, capturedAt } = req.body;

      const [student, exam] = await Promise.all([
        User.findById(studentId),
        Exam.findById(examId),
      ]);
      if (!student || !exam) {
        return res.status(404).json({ message: 'Student or exam not found for alert.' });
      }

      const alert = await ProctoringAlert.create({
        student: student._id,
        exam: exam._id,
        eventType,
        faceCount: Number(faceCount),
        severity: severity || (eventType === 'MULTIPLE_FACES' ? 'High' : 'Medium'),
        message,
        reviewStatus: 'Needs Review',
        capturedAt: capturedAt ? new Date(capturedAt) : new Date(),
      });

      const populated = await alert.populate([
        { path: 'student', select: 'fullName email rollNumber' },
        { path: 'exam', select: 'title subject' },
      ]);

      return res.status(201).json({
        message: 'Proctoring alert recorded for review.',
        alert: serializeAlert(populated),
      });
    } catch (err) {
      return next(err);
    }
  }
);

// GET /api/proctoring/alerts - Admin views all proctoring alerts
router.get('/alerts', protect, requireRole('admin'), async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.examId) filter.exam = req.query.examId;
    if (req.query.reviewStatus) filter.reviewStatus = req.query.reviewStatus;

    const alerts = await ProctoringAlert.find(filter)
      .populate('student', 'fullName email rollNumber')
      .populate('exam', 'title subject')
      .sort({ capturedAt: -1 })
      .limit(200);

    return res.json({ alerts: alerts.map(serializeAlert) });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/proctoring/alerts/:id/review - Admin updates review status of an alert
router.patch(
  '/alerts/:id/review',
  protect,
  requireRole('admin'),
  [
    param('id').isMongoId().withMessage('Invalid alert ID'),
    body('reviewStatus')
      .isIn(['Needs Review', 'Reviewed - Cleared', 'Reviewed - Flagged'])
      .withMessage('Invalid reviewStatus'),
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const alert = await ProctoringAlert.findByIdAndUpdate(
        req.params.id,
        { reviewStatus: req.body.reviewStatus },
        { new: true }
      )
        .populate('student', 'fullName email rollNumber')
        .populate('exam', 'title subject');

      if (!alert) {
        return res.status(404).json({ message: 'Proctoring alert not found.' });
      }

      return res.json({
        message: 'Alert review status updated.',
        alert: serializeAlert(alert),
      });
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
