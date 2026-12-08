import { Router } from 'express';
import { login, me, register } from '../controllers/auth.controller';
import { limitAttempts } from '../middleware/limit-attempts';
import { requireAuth } from '../middleware/require-auth';

export function createAuthRouter() {
  const router = Router();
  const limit = limitAttempts();

  router.post('/register', limit, register);
  router.post('/login', limit, login);
  router.get('/me', requireAuth, me);

  return router;
}
