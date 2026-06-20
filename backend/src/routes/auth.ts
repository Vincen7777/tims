import { Router, Request, Response, NextFunction } from 'express';
import { login } from '../services/authService';

const router = Router();

// POST /api/v1/auth/login
router.post('/login', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      res.status(400).json({ error: 'Username dan password wajib diisi' });
      return;
    }

    const result = await login({ username, password });
    res.json(result);
  } catch (error) {
    next(error);
  }
});

export default router;
