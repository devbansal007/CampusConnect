import type { NextFunction, Request, Response } from 'express';
import {
  claimInitialAdmin,
  createPasswordResetToken,
  createStudentUser,
  isAdminClaimed,
  resetPasswordWithToken,
  updateUserProfile,
  verifyUserCredentials,
} from '../repositories/store.ts';
import {
  clearAuthCookie,
  setAuthCookie,
  signAuthToken,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import { sendPasswordResetEmail } from '../services/emailService.ts';
import {
  isStrongPassword,
  isValidEmail,
  sanitizeText,
  validateStudentRegistration,
} from '../utils/validation.ts';
import { env } from '../config/env.ts';

export async function getAdminSetupStatus(_req: Request, res: Response, next: NextFunction) {
  try {
    const claimed = await isAdminClaimed();
    res.json({ success: true, data: { adminClaimed: claimed } });
  } catch (err) {
    next(err);
  }
}

export async function setupInitialAdmin(req: Request, res: Response, next: NextFunction) {
  try {
    const name = sanitizeText(req.body?.name, 100);
    const email = sanitizeText(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    const errors: Record<string, string> = {};
    if (name.length < 2) errors.name = 'Administrator name must be at least 2 characters.';
    if (!isValidEmail(email)) errors.email = 'Valid email address is required.';
    if (!isStrongPassword(password)) errors.password = 'Password must be at least 8 characters.';

    if (Object.keys(errors).length > 0) {
      res.status(400).json({ success: false, message: 'Validation failed.', errors });
      return;
    }

    const admin = await claimInitialAdmin({ name, email, password });
    const token = signAuthToken(admin);
    setAuthCookie(res, req, token);
    res.status(201).json({ success: true, data: { user: admin, token } });
  } catch (err) {
    next(err);
  }
}

export async function registerStudent(req: Request, res: Response, next: NextFunction) {
  try {
    const validation = validateStudentRegistration(req.body || {});
    if (!validation.valid) {
      res.status(400).json({
        success: false,
        message: 'Please review the highlighted registration fields.',
        errors: validation.errors,
      });
      return;
    }

    const user = await createStudentUser(validation.data);
    const token = signAuthToken(user);
    setAuthCookie(res, req, token);
    res.status(201).json({ success: true, data: { user, token } });
  } catch (err) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const email = sanitizeText(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!isValidEmail(email) || !password) {
      res.status(400).json({
        success: false,
        message: 'Valid email and password are required.',
      });
      return;
    }

    const user = await verifyUserCredentials(email, password);
    if (!user) {
      res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
      return;
    }

    const token = signAuthToken(user);
    setAuthCookie(res, req, token);
    res.json({ success: true, data: { user, token } });
  } catch (err) {
    next(err);
  }
}

export async function logout(req: Request, res: Response) {
  clearAuthCookie(res, req);
  res.json({ success: true, message: 'Signed out successfully.' });
}

export async function getMe(req: AuthenticatedRequest, res: Response) {
  res.json({ success: true, data: { user: req.user } });
}

export async function getSession(req: AuthenticatedRequest, res: Response) {
  res.json({ success: true, data: { user: req.user || null } });
}

export async function updateProfile(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }
    const name = sanitizeText(req.body?.name, 100);
    const department = sanitizeText(req.body?.department, 100);
    const academicYear = sanitizeText(req.body?.academicYear, 40);

    const errors: Record<string, string> = {};
    if (name && name.length < 2) errors.name = 'Name must be at least 2 characters.';
    if (department && department.length < 2) errors.department = 'Department is required.';
    if (academicYear && academicYear.length < 2) errors.academicYear = 'Academic year is required.';
    if (Object.keys(errors).length > 0) {
      res.status(400).json({ success: false, message: 'Invalid profile values.', errors });
      return;
    }

    const updated = await updateUserProfile(req.user.id, {
      ...(name ? { name } : {}),
      ...(department ? { department } : {}),
      ...(academicYear ? { academicYear } : {}),
    });

    res.json({ success: true, data: { user: updated } });
  } catch (err) {
    next(err);
  }
}

export async function forgotPassword(req: Request, res: Response, next: NextFunction) {
  try {
    const email = sanitizeText(req.body?.email, 160).toLowerCase();
    if (!isValidEmail(email)) {
      res.status(400).json({ success: false, message: 'Enter a valid email address.' });
      return;
    }

    const resetData = await createPasswordResetToken(email);
    let emailResult = {
      sent: false,
      configured: Boolean(env.resend.apiKey),
      message: Boolean(env.resend.apiKey)
        ? 'If an account matches this email, reset instructions have been sent.'
        : 'Resend email service is not configured (set RESEND_API_KEY in server environment).',
    };

    if (resetData && env.resend.apiKey) {
      const resetUrl = `${env.appUrl.replace(/\/$/, '')}/reset-password?token=${encodeURIComponent(resetData.token)}`;
      emailResult = await sendPasswordResetEmail({
        email: resetData.user.email,
        name: resetData.user.name,
        resetUrl,
      });
    }

    res.json({
      success: true,
      message: emailResult.configured
        ? 'If an account matches that email, password reset instructions have been dispatched.'
        : 'Password reset link could not be emailed because Resend is not configured on the server.',
      data: { emailDelivery: emailResult },
    });
  } catch (err) {
    next(err);
  }
}

export async function resetPassword(req: Request, res: Response, next: NextFunction) {
  try {
    const token = sanitizeText(req.body?.token, 128);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!token || !isStrongPassword(password)) {
      res.status(400).json({
        success: false,
        message: 'A valid reset token and password (minimum 8 characters) are required.',
      });
      return;
    }

    const ok = await resetPasswordWithToken(token, password);
    if (!ok) {
      res.status(400).json({
        success: false,
        message: 'Reset token is invalid or has expired.',
      });
      return;
    }

    res.json({ success: true, message: 'Password updated successfully. You may now sign in.' });
  } catch (err) {
    next(err);
  }
}
