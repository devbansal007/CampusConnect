import crypto from 'node:crypto';

const runtimeJwtSecret = crypto.randomBytes(32).toString('hex');

export const env = {
  port: Number(process.env.PORT || 3000),
  nodeEnv: process.env.NODE_ENV || 'development',
  appUrl: process.env.APP_URL || 'http://localhost:3000',
  jwtSecret:
    process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length >= 16
      ? process.env.JWT_SECRET.trim()
      : runtimeJwtSecret,
  mongoUri: (process.env.MONGODB_URI || '').trim(),
  adminSeedPasscode: (process.env.ADMIN_SEED_PASSCODE || '').trim(),
  cloudinary: {
    cloudName: (process.env.CLOUDINARY_CLOUD_NAME || '').trim(),
    apiKey: (process.env.CLOUDINARY_API_KEY || '').trim(),
    apiSecret: (process.env.CLOUDINARY_API_SECRET || '').trim(),
  },
  resend: {
    apiKey: (process.env.RESEND_API_KEY || '').trim(),
    fromEmail: (process.env.RESEND_FROM_EMAIL || 'CampusConnect <onboarding@resend.dev>').trim(),
  },
  googleCalendar: {
    clientId: (process.env.GOOGLE_CLIENT_ID || '').trim(),
    clientSecret: (process.env.GOOGLE_CLIENT_SECRET || '').trim(),
  },
  corsOrigins: (process.env.CORS_ORIGIN || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
};

export function getIntegrationStatus() {
  return {
    database: env.mongoUri ? 'mongodb' : 'local-persistent',
    cloudinary: Boolean(env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret),
    resend: Boolean(env.resend.apiKey),
    googleCalendarOAuth: Boolean(env.googleCalendar.clientId && env.googleCalendar.clientSecret),
    googleCalendarLinks: true,
  };
}
