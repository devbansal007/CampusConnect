import { Router } from 'express';
import multer from 'multer';
import rateLimit from 'express-rate-limit';
import {
  forgotPassword,
  getAdminSetupStatus,
  getMe,
  getSession,
  login,
  logout,
  registerStudent,
  resetPassword,
  setupInitialAdmin,
  updateProfile,
} from '../controllers/authController.ts';
import {
  addEvent,
  downloadEventIcs,
  editEvent,
  getEvent,
  getEvents,
  removeEvent,
} from '../controllers/eventController.ts';
import {
  createRegistration,
  deleteRegistration,
  getEventRegistrations,
  getMyRegistrations,
} from '../controllers/registrationController.ts';
import {
  addAnnouncement,
  editAnnouncement,
  getAnnouncements,
  removeAnnouncement,
} from '../controllers/announcementController.ts';
import {
  getAdminDashboard,
  getAdminUsers,
  getAnalytics,
  getIntegrationsStatus,
  uploadPoster,
} from '../controllers/adminController.ts';
import { authenticate, blockNoSqlOperators, optionalAuthenticate, requireAdmin } from '../middleware/auth.ts';

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many authentication attempts. Please wait a few minutes.' },
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPEG, PNG, and WebP poster images are allowed.'));
    }
  },
});

export const apiRouter = Router();

apiRouter.use(blockNoSqlOperators);

// Auth routes
apiRouter.get('/auth/admin-status', getAdminSetupStatus);
apiRouter.post('/auth/setup-admin', authLimiter, setupInitialAdmin);
apiRouter.post('/auth/register', authLimiter, registerStudent);
apiRouter.post('/auth/login', authLimiter, login);
apiRouter.post('/auth/logout', logout);
apiRouter.get('/auth/session', optionalAuthenticate, getSession);
apiRouter.get('/auth/me', authenticate, getMe);
apiRouter.put('/auth/profile', authenticate, updateProfile);
apiRouter.post('/auth/forgot-password', authLimiter, forgotPassword);
apiRouter.post('/auth/reset-password', authLimiter, resetPassword);

// Event routes
apiRouter.get('/events', getEvents);
apiRouter.get('/events/:id', getEvent);
apiRouter.get('/events/:id/ics', downloadEventIcs);
apiRouter.post('/events', authenticate, requireAdmin, addEvent);
apiRouter.put('/events/:id', authenticate, requireAdmin, editEvent);
apiRouter.delete('/events/:id', authenticate, requireAdmin, removeEvent);

// Registration routes
apiRouter.post('/registrations', authenticate, createRegistration);
apiRouter.get('/registrations/my', authenticate, getMyRegistrations);
apiRouter.get('/registrations/event/:eventId', authenticate, requireAdmin, getEventRegistrations);
apiRouter.delete('/registrations/:id', authenticate, deleteRegistration);

// Announcement routes
apiRouter.get('/announcements', getAnnouncements);
apiRouter.post('/announcements', authenticate, requireAdmin, addAnnouncement);
apiRouter.put('/announcements/:id', authenticate, requireAdmin, editAnnouncement);
apiRouter.delete('/announcements/:id', authenticate, requireAdmin, removeAnnouncement);

// Admin & Integrations routes
apiRouter.get('/admin/dashboard', authenticate, requireAdmin, getAdminDashboard);
apiRouter.get('/admin/users', authenticate, requireAdmin, getAdminUsers);
apiRouter.get('/admin/analytics', authenticate, requireAdmin, getAnalytics);
apiRouter.post('/admin/upload-poster', authenticate, requireAdmin, upload.single('poster'), uploadPoster);
apiRouter.get('/integrations/status', getIntegrationsStatus);
