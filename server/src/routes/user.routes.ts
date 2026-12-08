import { Router } from 'express';
import {
  changeMyPassword,
  removeMyPhoto,
  updateMe,
  uploadMyPhoto,
} from '../controllers/account.controller';
import { limitAttempts } from '../middleware/limit-attempts';
import { requireAuth } from '../middleware/require-auth';
import { uploadOnePhoto } from '../middleware/upload-photo';

// every role edits their own account here
export function createUserRouter() {
  const router = Router();

  // these check the current password, so wrong guesses are limited (one count for both)
  const limitWrongTries = limitAttempts({ onlyFailures: true });
  router.patch('/me', requireAuth, limitWrongTries, updateMe);
  router.put('/me/password', requireAuth, limitWrongTries, changeMyPassword);
  // check the login before reading the file, so strangers can't upload
  router.put('/me/photo', requireAuth, uploadOnePhoto, uploadMyPhoto);
  router.delete('/me/photo', requireAuth, removeMyPhoto);

  return router;
}
