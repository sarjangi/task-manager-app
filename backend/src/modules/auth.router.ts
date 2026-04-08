import { Router, Request, Response } from 'express';

import { User } from '../models/User.js';
import { generateAccessToken, authenticate } from '../common/middleware/auth.js';
import { authLimiter, signupLimiter, generalLimiter } from '../common/middleware/rate-limit.js';
import { validateBody } from '../common/middleware/validate.js';
import { signupSchema, loginSchema, SignupInput, LoginInput } from '../common/schemas/validation.js';

const router = Router();


// Get all users (for task assignment)
router.get('/users', generalLimiter, authenticate, async (_req: Request, res: Response) => {
  try {
    const users = await User.find({}, '_id email name avatar_url').lean();
    return res.json({ success: true, data: users });
  } catch (err) {
    return res.status(500).json({ success: false, error: { message: 'Failed to fetch users' } });
  }
});

// Search users by email (for member invite)
router.get('/users/search', generalLimiter, authenticate, async (req: Request, res: Response) => {
  try {
    const { email } = req.query;
    if (!email || typeof email !== 'string') {
      return res.status(400).json({ success: false, error: { message: 'Email query required' } });
    }
    // Sanitize input to prevent ReDoS
    const sanitizedEmail = email.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const users = await User.find(
      { email: { $regex: sanitizedEmail, $options: 'i' } },
      '_id email name avatar_url'
    ).limit(10).lean();
    return res.json({ success: true, data: users });
  } catch (err) {
    return res.status(500).json({ success: false, error: { message: 'Search failed' } });
  }
});


// Signup endpoint with rate limiting and validation
router.post('/signup', signupLimiter, validateBody(signupSchema), async (req: Request, res: Response) => {
  try {
    const { email, password, name } = req.body as SignupInput;
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ success: false, error: { message: 'Email already registered' } });
    }
    // User model expects password_hash
    const user = await User.create({ email: email.toLowerCase(), password_hash: password, name });
    const token = generateAccessToken(user._id.toString());
    return res.status(201).json({ success: true, data: { token, user: { _id: user._id, email: user.email, name: user.name } } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { message: 'Signup failed' } });
  }
});


// Login endpoint with rate limiting
router.post('/login', authLimiter, validateBody(loginSchema), async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body as LoginInput;
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({ success: false, error: { message: 'Invalid credentials' } });
    }
    const valid = await user.comparePassword(password);
    if (!valid) {
      return res.status(401).json({ success: false, error: { message: 'Invalid credentials' } });
    }
    const token = generateAccessToken(user._id.toString());
    return res.json({ success: true, data: { token, user: { _id: user._id, email: user.email, name: user.name } } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { message: 'Login failed' } });
  }
});

export default router;
