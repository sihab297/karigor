import { rateLimit } from 'express-rate-limit';

// slows down password guessing: 20 tries in 15 minutes from one IP.
// Call it once per app, so every app (and every test) starts with a fresh count.
export function limitAttempts({ onlyFailures = false } = {}) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    // true: only tries that fail count, so normal use never hits the limit
    skipSuccessfulRequests: onlyFailures,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json({
        error: {
          code: 'TOO_MANY_ATTEMPTS',
          message: 'Too many attempts. Please wait a few minutes and try again.',
        },
      });
    },
  });
}
