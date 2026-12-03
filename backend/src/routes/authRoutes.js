import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { body } from 'express-validator';
import { User } from '../models/User.js';
import { protect } from '../middleware/auth.js';
import { handleValidation } from '../middleware/validate.js';

const router = express.Router();

function signToken(user) {
  return jwt.sign(
    { userId: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function serializeUser(user) {
  return {
    id: user._id,
    fullName: user.fullName,
    email: user.email,
    rollNumber: user.rollNumber,
    role: user.role,
  };
}

// POST /api/auth/register - Student registration
router.post(
  '/register',
  [
    body('fullName').trim().isLength({ min: 2, max: 80 }).withMessage('Full name must be 2-80 characters'),
    body('rollNumber').trim().notEmpty().withMessage('Student ID / Roll Number is required'),
    body('email').trim().isEmail().withMessage('Please enter a valid email address').normalizeEmail(),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters long'),
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const { fullName, rollNumber, email, password } = req.body;

      const existing = await User.findOne({ email });
      if (existing) {
        return res.status(409).json({ message: 'An account with this email already exists.' });
      }

      const passwordHash = await bcrypt.hash(password, 12);
      const user = await User.create({
        fullName,
        rollNumber,
        email,
        passwordHash,
        role: 'student',
      });

      const token = signToken(user);
      return res.status(201).json({
        message: 'Student registered successfully.',
        token,
        user: serializeUser(user),
      });
    } catch (err) {
      return next(err);
    }
  }
);

// POST /api/auth/login - Student login
router.post(
  '/login',
  [
    body('email').trim().isEmail().withMessage('Please enter a valid email address').normalizeEmail(),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const { email, password } = req.body;

      const user = await User.findOne({ email }).select('+passwordHash');
      if (!user || user.role !== 'student') {
        return res.status(401).json({ message: 'Invalid student email or password.' });
      }

      const isMatch = await bcrypt.compare(password, user.passwordHash);
      if (!isMatch) {
        return res.status(401).json({ message: 'Invalid student email or password.' });
      }

      const token = signToken(user);
      return res.json({
        message: 'Login successful.',
        token,
        user: serializeUser(user),
      });
    } catch (err) {
      return next(err);
    }
  }
);

// POST /api/auth/admin/login - Admin authentication
router.post(
  '/admin/login',
  [
    body('email').trim().isEmail().withMessage('Please enter a valid admin email').normalizeEmail(),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const { email, password } = req.body;

      const user = await User.findOne({ email }).select('+passwordHash');
      if (!user || user.role !== 'admin') {
        return res.status(401).json({ message: 'Invalid administrator credentials.' });
      }

      const isMatch = await bcrypt.compare(password, user.passwordHash);
      if (!isMatch) {
        return res.status(401).json({ message: 'Invalid administrator credentials.' });
      }

      const token = signToken(user);
      return res.json({
        message: 'Admin login successful.',
        token,
        user: serializeUser(user),
      });
    } catch (err) {
      return next(err);
    }
  }
);

// GET /api/auth/me - Current authenticated user profile
router.get('/me', protect, (req, res) => {
  res.json({ user: serializeUser(req.user) });
});

export default router;
