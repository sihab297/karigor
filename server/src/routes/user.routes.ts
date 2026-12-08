import { Router } from 'express';
import { removeMyPhoto, updateMe, uploadMyPhoto } from '../controllers/account.controller';
import { limitAttempts } from '../middleware/limit-attempts';
import { requireAuth } from '../middleware/require-auth';
import { uploadOnePhoto } from '../middleware/upload-photo';

// every role edits their own account here
export function createUserRouter() {
  const router = Router();

  // a phone change checks the password, so wrong guesses are limited
  router.patch('/me', requireAuth, limitAttempts({ onlyFailures: true }), updateMe);
  // check the login before reading the file, so strangers can't upload
  router.put('/me/photo', requireAuth, uploadOnePhoto, uploadMyPhoto);
  router.delete('/me/photo', requireAuth, removeMyPhoto);

  return router;
}
