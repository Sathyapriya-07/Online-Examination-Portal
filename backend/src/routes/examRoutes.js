import express from 'express';
import { body, param } from 'express-validator';
import { Exam } from '../models/Exam.js';
import { protect, requireRole } from '../middleware/auth.js';
import { handleValidation } from '../middleware/validate.js';

const router = express.Router();

function formatExamForStudent(examDoc) {
  const exam = examDoc.toObject({ virtuals: true });
  return {
    id: exam._id,
    title: exam.title,
    subject: exam.subject,
    description: exam.description,
    durationMinutes: exam.durationMinutes,
    proctored: exam.proctored,
    isPublished: exam.isPublished,
    totalMarks: exam.totalMarks,
    questionCount: exam.questions.length,
    questions: exam.questions.map((q) => ({
      id: q._id,
      text: q.text,
      options: q.options,
      marks: q.marks,
    })),
    createdAt: exam.createdAt,
  };
}

function formatExamForAdmin(examDoc) {
  const exam = examDoc.toObject({ virtuals: true });
  return {
    id: exam._id,
    title: exam.title,
    subject: exam.subject,
    description: exam.description,
    durationMinutes: exam.durationMinutes,
    proctored: exam.proctored,
    isPublished: exam.isPublished,
    totalMarks: exam.totalMarks,
    questionCount: exam.questions.length,
    questions: exam.questions.map((q) => ({
      id: q._id,
      text: q.text,
      options: q.options,
      correctIndex: q.correctIndex,
      marks: q.marks,
    })),
    createdAt: exam.createdAt,
  };
}

const examValidators = [
  body('title').trim().isLength({ min: 3, max: 120 }).withMessage('Exam title must be 3-120 characters'),
  body('subject').trim().isLength({ min: 2, max: 80 }).withMessage('Subject is required'),
  body('description').optional().trim().isLength({ max: 500 }).withMessage('Description too long'),
  body('durationMinutes')
    .isInt({ min: 1, max: 300 })
    .withMessage('Duration must be between 1 and 300 minutes'),
  body('proctored').optional().isBoolean().withMessage('proctored must be boolean'),
  body('isPublished').optional().isBoolean().withMessage('isPublished must be boolean'),
];

const questionValidators = [
  body('text').trim().isLength({ min: 3, max: 1000 }).withMessage('Question text is required'),
  body('options')
    .isArray({ min: 4, max: 4 })
    .withMessage('Exactly 4 answer options are required'),
  body('options.*').trim().notEmpty().withMessage('All 4 options must be non-empty'),
  body('correctIndex')
    .isInt({ min: 0, max: 3 })
    .withMessage('correctIndex must be between 0 and 3'),
  body('marks').optional().isInt({ min: 1, max: 100 }).withMessage('Marks must be between 1 and 100'),
];

// GET /api/exams - List published exams for students
router.get('/', protect, async (req, res, next) => {
  try {
    const exams = await Exam.find({ isPublished: true }).sort({ createdAt: -1 });
    return res.json({ exams: exams.map(formatExamForStudent) });
  } catch (err) {
    return next(err);
  }
});

// GET /api/exams/admin/all - List all exams with answers for admins
router.get('/admin/all', protect, requireRole('admin'), async (req, res, next) => {
  try {
    const exams = await Exam.find().sort({ createdAt: -1 });
    return res.json({ exams: exams.map(formatExamForAdmin) });
  } catch (err) {
    return next(err);
  }
});

// GET /api/exams/:id - Get single exam (strips correctIndex for students)
router.get(
  '/:id',
  protect,
  [param('id').isMongoId().withMessage('Invalid exam ID')],
  handleValidation,
  async (req, res, next) => {
    try {
      const exam = await Exam.findById(req.params.id);
      if (!exam) {
        return res.status(404).json({ message: 'Exam not found.' });
      }
      if (!exam.isPublished && req.user.role !== 'admin') {
        return res.status(403).json({ message: 'This exam is not published yet.' });
      }
      const formatted =
        req.user.role === 'admin' ? formatExamForAdmin(exam) : formatExamForStudent(exam);
      return res.json({ exam: formatted });
    } catch (err) {
      return next(err);
    }
  }
);

// POST /api/exams - Admin creates a new exam
router.post('/', protect, requireRole('admin'), examValidators, handleValidation, async (req, res, next) => {
  try {
    const { title, subject, description, durationMinutes, proctored, isPublished } = req.body;
    const exam = await Exam.create({
      title,
      subject,
      description: description || '',
      durationMinutes: Number(durationMinutes),
      proctored: proctored !== undefined ? Boolean(proctored) : true,
      isPublished: isPublished !== undefined ? Boolean(isPublished) : true,
      createdBy: req.user._id,
    });
    return res.status(201).json({
      message: 'Exam created successfully.',
      exam: formatExamForAdmin(exam),
    });
  } catch (err) {
    return next(err);
  }
});

// PUT /api/exams/:id - Admin updates an exam
router.put(
  '/:id',
  protect,
  requireRole('admin'),
  [param('id').isMongoId().withMessage('Invalid exam ID'), ...examValidators],
  handleValidation,
  async (req, res, next) => {
    try {
      const { title, subject, description, durationMinutes, proctored, isPublished } = req.body;
      const exam = await Exam.findById(req.params.id);
      if (!exam) {
        return res.status(404).json({ message: 'Exam not found.' });
      }

      exam.title = title;
      exam.subject = subject;
      if (description !== undefined) exam.description = description;
      exam.durationMinutes = Number(durationMinutes);
      if (proctored !== undefined) exam.proctored = Boolean(proctored);
      if (isPublished !== undefined) exam.isPublished = Boolean(isPublished);

      await exam.save();
      return res.json({
        message: 'Exam updated successfully.',
        exam: formatExamForAdmin(exam),
      });
    } catch (err) {
      return next(err);
    }
  }
);

// DELETE /api/exams/:id - Admin deletes an exam
router.delete(
  '/:id',
  protect,
  requireRole('admin'),
  [param('id').isMongoId().withMessage('Invalid exam ID')],
  handleValidation,
  async (req, res, next) => {
    try {
      const exam = await Exam.findByIdAndDelete(req.params.id);
      if (!exam) {
        return res.status(404).json({ message: 'Exam not found.' });
      }
      return res.json({ message: 'Exam deleted successfully.' });
    } catch (err) {
      return next(err);
    }
  }
);

// POST /api/exams/:id/questions - Admin adds a question to an exam
router.post(
  '/:id/questions',
  protect,
  requireRole('admin'),
  [param('id').isMongoId().withMessage('Invalid exam ID'), ...questionValidators],
  handleValidation,
  async (req, res, next) => {
    try {
      const exam = await Exam.findById(req.params.id);
      if (!exam) {
        return res.status(404).json({ message: 'Exam not found.' });
      }

      const { text, options, correctIndex, marks } = req.body;
      exam.questions.push({
        text,
        options: options.map((o) => o.trim()),
        correctIndex: Number(correctIndex),
        marks: marks ? Number(marks) : 5,
      });

      await exam.save();
      return res.status(201).json({
        message: 'Question added successfully.',
        exam: formatExamForAdmin(exam),
      });
    } catch (err) {
      return next(err);
    }
  }
);

// PUT /api/exams/:id/questions/:questionId - Admin updates a question
router.put(
  '/:id/questions/:questionId',
  protect,
  requireRole('admin'),
  [
    param('id').isMongoId().withMessage('Invalid exam ID'),
    param('questionId').isMongoId().withMessage('Invalid question ID'),
    ...questionValidators,
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const exam = await Exam.findById(req.params.id);
      if (!exam) {
        return res.status(404).json({ message: 'Exam not found.' });
      }

      const question = exam.questions.id(req.params.questionId);
      if (!question) {
        return res.status(404).json({ message: 'Question not found.' });
      }

      const { text, options, correctIndex, marks } = req.body;
      question.text = text;
      question.options = options.map((o) => o.trim());
      question.correctIndex = Number(correctIndex);
      if (marks !== undefined) question.marks = Number(marks);

      await exam.save();
      return res.json({
        message: 'Question updated successfully.',
        exam: formatExamForAdmin(exam),
      });
    } catch (err) {
      return next(err);
    }
  }
);

// DELETE /api/exams/:id/questions/:questionId - Admin removes a question
router.delete(
  '/:id/questions/:questionId',
  protect,
  requireRole('admin'),
  [
    param('id').isMongoId().withMessage('Invalid exam ID'),
    param('questionId').isMongoId().withMessage('Invalid question ID'),
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const exam = await Exam.findById(req.params.id);
      if (!exam) {
        return res.status(404).json({ message: 'Exam not found.' });
      }

      const question = exam.questions.id(req.params.questionId);
      if (!question) {
        return res.status(404).json({ message: 'Question not found.' });
      }

      question.deleteOne();
      await exam.save();
      return res.json({
        message: 'Question deleted successfully.',
        exam: formatExamForAdmin(exam),
      });
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
