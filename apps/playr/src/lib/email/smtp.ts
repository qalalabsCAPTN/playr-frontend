import 'server-only';
import { logEvent } from '@/lib/logger';

type MailPayload = {
  to: string;
  subject: string;
  text: string;
  html?: string;
};

/**
 * Transactional email via SMTP (nodemailer) when configured.
 * Never logs credentials. Safe no-op with structured log when missing.
 */
export async function sendTransactionalEmail(payload: MailPayload): Promise<{ sent: boolean; skipped?: string }> {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS || process.env.SMTP_PASSWORD;
  const from = process.env.TRANSACTIONAL_FROM_EMAIL || process.env.SMTP_FROM;

  if (!host || !user || !pass || !from) {
    logEvent('warn', 'email.smtp_unconfigured', {
      toDomain: payload.to.split('@')[1] || null,
      subject: payload.subject,
    });
    return { sent: false, skipped: 'OWNER ACTION REQUIRED — SMTP' };
  }

  try {
    // Dynamic import so build works without nodemailer until installed
    const nodemailer = await import('nodemailer');
    const transporter = nodemailer.createTransport({
      host,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth: { user, pass },
    });

    await transporter.sendMail({
      from,
      to: payload.to,
      subject: payload.subject,
      text: payload.text,
      html: payload.html,
    });

    logEvent('info', 'email.sent', {
      toDomain: payload.to.split('@')[1] || null,
      subject: payload.subject,
    });
    return { sent: true };
  } catch (err) {
    logEvent('error', 'email.send_failed', {
      error: err instanceof Error ? err.message : 'unknown',
    });
    throw err;
  }
}

export async function sendOrderConfirmationEmail(params: {
  to: string;
  orderNumber: string;
  grandTotal: number;
}) {
  return sendTransactionalEmail({
    to: params.to,
    subject: `playR order confirmed — ${params.orderNumber}`,
    text: `Thanks for your order ${params.orderNumber}. Total: ₹${params.grandTotal.toFixed(2)}.`,
    html: `<p>Thanks for your order <strong>${params.orderNumber}</strong>.</p><p>Total: ₹${params.grandTotal.toFixed(2)}</p>`,
  });
}

export async function sendPaymentFailedEmail(params: {
  to: string;
  orderNumber: string;
}) {
  return sendTransactionalEmail({
    to: params.to,
    subject: `playR payment unsuccessful — ${params.orderNumber}`,
    text: `We could not confirm payment for order ${params.orderNumber}. You can retry checkout.`,
  });
}
