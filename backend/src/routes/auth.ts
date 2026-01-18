import express from 'express';
import {
  login,
  refreshToken,
  verifyToken,
  logout,
} from '../controllers/authController';
import { protectedRoute } from '../middlewares/auth';

const router = express.Router();

router.post('/login', login);
router.post('/refresh', protectedRoute, refreshToken);
router.get('/verify', verifyToken);
router.get('/logout', logout);
export { router as auth };
