import nodemailer, { Transporter } from 'nodemailer';
import env from '../config/env';
import ApiError from '../utils/ApiError';
import logger from '../utils/logger';

interface TransporterOptions {
  host?: string;
  port?: number;
  secure?: boolean;
  user?: string;
  pass?: string;
}

interface SendMailOptions {
  to: string;
  subject?: string;
  html?: string;
  text?: string;
  smtpUser?: string;
  smtpPass?: string;
  from?: string;
}

interface MailResult {
  messageId: string;
  accepted: string[];
  rejected: string[];
  response: string;
}

export function createTransporter(options: TransporterOptions = {}): Transporter {
  const host = options.host || env.mail.host;
  const port = options.port || env.mail.port;
  const secure = options.secure !== undefined ? options.secure : env.mail.secure;
  const user = options.user || env.mail.user;
  const pass = options.pass || env.mail.pass;

  if (!user) {
    throw new ApiError(
      400,
      'Chưa cấu hình SMTP_USER trong file .env và không truyền smtpUser trong request body'
    );
  }

  if (!pass) {
    throw new ApiError(
      400,
      'Chưa cấu hình SMTP_PASS trong file .env và không truyền smtpPass trong request body'
    );
  }

  const transportConfig =
    host === 'smtp.gmail.com'
      ? {
        service: 'gmail',
        auth: {
          user,
          pass: pass.replace(/\s+/g, ''),
        },
      }
      : {
        host,
        port,
        secure,
        auth: {
          user,
          pass: pass.replace(/\s+/g, ''),
        },
      };

  return nodemailer.createTransport(transportConfig);
}

/**
 * Gửi email dùng cấu hình SMTP động từ .env hoặc request body
 */
export async function sendMail({ to, subject, html, text, smtpUser, smtpPass, from }: SendMailOptions): Promise<MailResult> {
  const senderUser = smtpUser || env.mail.user;
  const senderPass = smtpPass || env.mail.pass;
  const senderFrom = from || env.mail.from || senderUser;

  const transporter = createTransporter({
    user: senderUser,
    pass: senderPass,
  });

  const mailOptions = {
    from: senderFrom,
    to,
    subject: subject || 'Email thử nghiệm từ hệ thống THPT AI',
    text: text || 'Đây là email thử nghiệm gửi từ hệ thống backend THPT AI.',
    html: html || `<div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
      <h2 style="color: #2563eb;">THPT AI Backend - Test Email</h2>
      <p>Xin chào,</p>
      <p>Email này được gửi thành công từ hệ thống backend thông qua dịch vụ SMTP.</p>
      <hr style="border: none; border-top: 1px solid #eee;" />
      <p style="font-size: 12px; color: #777;">Thời gian gửi: ${new Date().toLocaleString('vi-VN')}</p>
    </div>`,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    logger.info('Gửi email thành công', { to, messageId: info.messageId });
    return {
      messageId: info.messageId,
      accepted: info.accepted as string[],
      rejected: info.rejected as string[],
      response: info.response ?? '',
    };
  } catch (error) {
    logger.error('Gửi mail thất bại qua SMTP', error, { to, subject });
    throw new ApiError(500, `Gửi mail không thành công: ${(error as Error).message}`);
  }
}

/**
 * Gửi email với cơ chế tự động thử lại (Retry) khi gặp sự cố mạng/SMTP tạm thời
 */
export async function sendMailWithRetry(
  options: SendMailOptions,
  maxRetries = 2,
  delayMs = 1000
): Promise<MailResult> {
  let attempt = 0;
  while (attempt <= maxRetries) {
    try {
      return await sendMail(options);
    } catch (err) {
      attempt++;
      if (attempt > maxRetries) {
        logger.error(`Đã thử gửi mail ${maxRetries + 1} lần nhưng đều thất bại`, err, { to: options.to });
        throw err;
      }
      logger.warn(`Lần gửi mail thứ ${attempt} thất bại, thử lại sau ${delayMs}ms...`, { to: options.to });
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw new ApiError(500, 'Không thể gửi email sau nhiều lần thử lại');
}
