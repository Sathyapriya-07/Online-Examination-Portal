import express from 'express';
import { body } from 'express-validator';
import { Exam } from '../models/Exam.js';
import { Result } from '../models/Result.js';
import { ProctoringAlert } from '../models/ProctoringAlert.js';
import { protect, requireRole } from '../middleware/auth.js';
import { handleValidation } from '../middleware/validate.js';

const router = express.Router();

// POST /api/results/submit - Save student answers and auto-calculate result
router.post(
  '/submit',
  protect,
  requireRole('student'),
  [
    body('examId').isMongoId().withMessage('Valid examId is required'),
    body('answers').isArray().withMessage('Answers must be an array'),
    body('answers.*.questionId').isMongoId().withMessage('Each answer needs a valid questionId'),
    body('answers.*.selectedIndex')
      .optional({ nullable: true })
      .isInt({ min: 0, max: 3 })
      .withMessage('selectedIndex must be between 0 and 3'),
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const { examId, answers } = req.body;
      const exam = await Exam.findById(examId);
      if (!exam) {
        return res.status(404).json({ message: 'Exam not found.' });
      }
      if (!exam.questions.length) {
        return res.status(400).json({ message: 'Cannot submit an exam with no questions.' });
      }

      const answerMap = new Map();
      for (const item of answers) {
        answerMap.set(String(item.questionId), item.selectedIndex ?? null);
      }

      let score = 0;
      let totalMarks = 0;
      let correctCount = 0;

      const evaluatedAnswers = exam.questions.map((question) => {
        const qId = String(question._id);
        const selectedIndex = answerMap.has(qId) ? answerMap.get(qId) : null;
        const isCorrect = selectedIndex !== null && selectedIndex === question.correctIndex;
        const marksAwarded = isCorrect ? question.marks : 0;

        totalMarks += question.marks;
        if (isCorrect) {
          score += question.marks;
          correctCount += 1;
        }

        return {
          questionId: question._id,
          questionText: question.text,
          selectedIndex,
          correctIndex: question.correctIndex,
          isCorrect,
          marksAwarded,
        };
      });

      const percentage = totalMarks > 0 ? Math.round((score / totalMarks) * 100) : 0;
      const passed = percentage >= 40;
      const alertsCount = await ProctoringAlert.countDocuments({
        student: req.user._id,
        exam: exam._id,
      });

      const result = await Result.create({
        student: req.user._id,
        exam: exam._id,
        examTitle: exam.title,
        examSubject: exam.subject,
        answers: evaluatedAnswers,
        score,
        totalMarks,
        correctCount,
        totalQuestions: exam.questions.length,
        percentage,
        passed,
        alertsCount,
      });

      return res.status(201).json({
        message: 'Exam submitted and graded automatically.',
        result: {
          id: result._id,
          examId: result.exam,
          examTitle: result.examTitle,
          examSubject: result.examSubject,
          score: result.score,
          totalMarks: result.totalMarks,
          correctCount: result.correctCount,
          totalQuestions: result.totalQuestions,
          percentage: result.percentage,
          passed: result.passed,
          alertsCount: result.alertsCount,
          submittedAt: result.submittedAt,
        },
      });
    } catch (err) {
      return next(err);
    }
  }
);

// GET /api/results/my - Get logged-in student's results
router.get('/my', protect, requireRole('student'), async (req, res, next) => {
  try {
    const results = await Result.find({ student: req.user._id }).sort({ submittedAt: -1 });
    return res.json({
      results: results.map((r) => ({
        id: r._id,
        examId: r.exam,
        examTitle: r.examTitle,
        examSubject: r.examSubject,
        score: r.score,
        totalMarks: r.totalMarks,
        correctCount: r.correctCount,
        totalQuestions: r.totalQuestions,
        percentage: r.percentage,
        passed: r.passed,
        alertsCount: r.alertsCount,
        submittedAt: r.submittedAt,
      })),
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/results - Admin views all student results
router.get('/', protect, requireRole('admin'), async (req, res, next) => {
  try {
    const results = await Result.find()
      .populate('student', 'fullName email rollNumber')
      .sort({ submittedAt: -1 });

    return res.json({
      results: results.map((r) => ({
        id: r._id,
        studentName: r.student?.fullName || 'Unknown Student',
        studentEmail: r.student?.email || '',
        rollNumber: r.student?.rollNumber || '',
        examTitle: r.examTitle,
        score: r.score,
        totalMarks: r.totalMarks,
        percentage: r.percentage,
        passed: r.passed,
        alertsCount: r.alertsCount,
        submittedAt: r.submittedAt,
      })),
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
