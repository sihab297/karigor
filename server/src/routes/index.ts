import { Router } from 'express';
import { createAuthRouter } from './auth.routes';
import { healthRouter } from './health.routes';
import { technicianRouter } from './technician.routes';
import { adminRouter } from './admin.routes';
import { catalogRouter } from './catalog.routes';
import { problemRouter } from './problem.routes';
import { bookingRouter } from './booking.routes';
import { createUserRouter } from './user.routes';

export function createApiRouter() {
  const router = Router();

  router.use('/health', healthRouter);
  router.use('/auth', createAuthRouter());
  router.use('/users', createUserRouter());
  router.use(catalogRouter);
  router.use('/problems', problemRouter);
  router.use('/bookings', bookingRouter);
  router.use('/technicians', technicianRouter);
  router.use('/admin', adminRouter);

  return router;
}
