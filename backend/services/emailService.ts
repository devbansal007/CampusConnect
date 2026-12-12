import { Resend } from 'resend';
import { env } from '../config/env.ts';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderEmailShell(heading: string, preheader: string, bodyHtml: string): string {
  return `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#080B16;color:#FFFFFF;font-family:'Plus Jakarta Sans',Arial,sans-serif;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#080B16;padding:32px 16px;">
      <tr>
        <td align="center">
          <table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#101626;border:1px solid rgba(255,255,255,0.09);border-radius:12px;overflow:hidden;">
            <tr>
              <td style="padding:24px 28px;border-bottom:1px solid rgba(255,255,255,0.09);">
                <div style="font-size:16px;font-weight:700;color:#FFFFFF;letter-spacing:-0.02em;">CampusConnect</div>
                <div style="font-size:12px;color:#A5ADC0;margin-top:4px;">${escapeHtml(preheader)}</div>
              </td>
            </tr>
            <tr>
              <td style="padding:28px;">
                <h1 style="margin:0 0 16px 0;font-size:22px;line-height:1.3;color:#FFFFFF;">${escapeHtml(heading)}</h1>
                <div style="font-size:14px;line-height:1.6;color:#A5ADC0;">${bodyHtml}</div>
              </td>
            </tr>
            <tr>
              <td style="padding:18px 28px;background:#080B16;border-top:1px solid rgba(255,255,255,0.09);font-size:12px;color:#A5ADC0;">
                CampusConnect University Portal · Discover. Connect. Participate. Experience.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export interface EmailDeliveryResult {
  sent: boolean;
  configured: boolean;
  message: string;
  id?: string;
}

async function sendEmail(to: string, subject: string, html: string): Promise<EmailDeliveryResult> {
  if (!env.resend.apiKey) {
    return {
      sent: false,
      configured: false,
      message: 'Resend email delivery is not configured (set RESEND_API_KEY in environment secrets).',
    };
  }
  try {
    const resend = new Resend(env.resend.apiKey);
    const { data, error } = await resend.emails.send({
      from: env.resend.fromEmail,
      to,
      subject,
      html,
    });
    if (error) {
      return {
        sent: false,
        configured: true,
        message: error.message || 'Resend failed to deliver email.',
      };
    }
    return {
      sent: true,
      configured: true,
      id: data?.id,
      message: 'Email delivered via Resend.',
    };
  } catch (err) {
    return {
      sent: false,
      configured: true,
      message: err instanceof Error ? err.message : 'Email delivery error.',
    };
  }
}

export async function sendRegistrationConfirmationEmail(params: {
  studentEmail: string;
  studentName: string;
  eventTitle: string;
  eventDate: string;
  startTime: string;
  venue: string;
}) {
  const html = renderEmailShell(
    'Registration Confirmed',
    'Your CampusConnect Seat Reservation',
    `<p style="margin:0 0 12px 0;">Hello ${escapeHtml(params.studentName)},</p>
     <p style="margin:0 0 16px 0;">Your seat is confirmed for <strong style="color:#FFFFFF;">${escapeHtml(params.eventTitle)}</strong>.</p>
     <table width="100%" cellpadding="8" cellspacing="0" style="background:#151A2B;border-radius:8px;border:1px solid rgba(255,255,255,0.09);margin-bottom:16px;">
       <tr><td style="color:#A5ADC0;font-size:13px;">Date</td><td style="color:#FFFFFF;font-size:13px;text-align:right;">${escapeHtml(params.eventDate)}</td></tr>
       <tr><td style="color:#A5ADC0;font-size:13px;">Time</td><td style="color:#FFFFFF;font-size:13px;text-align:right;">${escapeHtml(params.startTime)}</td></tr>
       <tr><td style="color:#A5ADC0;font-size:13px;">Venue</td><td style="color:#FFFFFF;font-size:13px;text-align:right;">${escapeHtml(params.venue)}</td></tr>
     </table>
     <p style="margin:0;">Open your Student Dashboard anytime to manage your registration or add this event to Google Calendar.</p>`
  );
  return sendEmail(params.studentEmail, `Confirmed: ${params.eventTitle}`, html);
}

export async function sendPasswordResetEmail(params: {
  email: string;
  name: string;
  resetUrl: string;
}) {
  const html = renderEmailShell(
    'Reset Your Password',
    'CampusConnect Account Security',
    `<p style="margin:0 0 12px 0;">Hello ${escapeHtml(params.name)},</p>
     <p style="margin:0 0 18px 0;">We received a request to reset your CampusConnect password. Use the button below within 30 minutes.</p>
     <p style="margin:0 0 18px 0;"><a href="${escapeHtml(params.resetUrl)}" style="display:inline-block;padding:12px 20px;background:#815BFF;color:#FFFFFF;text-decoration:none;border-radius:8px;font-weight:600;">Reset Password</a></p>
     <p style="margin:0;font-size:12px;">If you did not request this, you can safely ignore this email.</p>`
  );
  return sendEmail(params.email, 'Reset your CampusConnect password', html);
}

export async function sendAnnouncementBroadcastEmail(params: {
  recipients: string[];
  title: string;
  message: string;
}) {
  if (!params.recipients.length) {
    return { sent: false, configured: Boolean(env.resend.apiKey), message: 'No recipients to notify.' };
  }
  const html = renderEmailShell(
    params.title,
    'CampusConnect Official Announcement',
    `<p style="margin:0 0 12px 0;">${escapeHtml(params.message)}</p>`
  );
  const results = await Promise.all(
    params.recipients.slice(0, 50).map((email) => sendEmail(email, `Announcement: ${params.title}`, html))
  );
  return {
    sent: results.some((r) => r.sent),
    configured: Boolean(env.resend.apiKey),
    message: results[0]?.message || 'Announcement processed.',
  };
}
