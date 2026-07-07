import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { AppConfig } from '../config/configuration';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: nodemailer.Transporter;
  private readonly from: string;
  private readonly appBaseUrl: string;

  constructor(private readonly config: ConfigService<AppConfig, true>) {
    const smtp = this.config.get('smtp', { infer: true });
    this.from = smtp.from;
    this.appBaseUrl = this.config.get('appBaseUrl', { infer: true });

    this.transporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.secure,
      // Auth is optional: dev relays (Mailpit) accept anonymous mail, while a
      // real relay such as relay1.dataart.com can be configured via env.
      auth: smtp.user
        ? { user: smtp.user, pass: smtp.password }
        : undefined,
    });
  }

  async sendVerificationEmail(email: string, token: string): Promise<void> {
    const link = `${this.appBaseUrl}/verify?token=${encodeURIComponent(token)}`;
    try {
      await this.transporter.sendMail({
        from: this.from,
        to: email,
        subject: 'Verify your Ticket Tracker account',
        text: `Confirm your email to activate your account.\n\nOpen this link within 24 hours:\n${link}\n\nIf you did not create this account, ignore this message.`,
        html: `<p>Confirm your email to activate your account.</p>
<p>Open this link within 24 hours:</p>
<p><a href="${link}">${link}</a></p>
<p>If you did not create this account, ignore this message.</p>`,
      });
      this.logger.log(`Verification email sent to ${email}`);
    } catch (err) {
      // Surface the failure so signup can respond honestly rather than
      // silently pretending an email was sent.
      this.logger.error(`Failed to send verification email to ${email}`, err as Error);
      throw err;
    }
  }
}
