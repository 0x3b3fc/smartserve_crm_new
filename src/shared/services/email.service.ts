import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  constructor(private readonly configService: ConfigService) {}

  async sendEmailVerification(email: string, token: string): Promise<void> {
    const verificationUrl = `${this.configService.get<string>('FRONTEND_URL')}/verify-email?token=${token}`;
    
    // In production, integrate with email service like SendGrid, AWS SES, etc.
    this.logger.log(`Email verification sent to ${email} with token: ${token}`);
    this.logger.log(`Verification URL: ${verificationUrl}`);
    
    // Example implementation with a real email service:
    // await this.emailProvider.send({
    //   to: email,
    //   subject: 'Verify your email address',
    //   template: 'email-verification',
    //   context: { verificationUrl }
    // });
  }

  async sendPasswordReset(email: string, token: string): Promise<void> {
    const resetUrl = `${this.configService.get<string>('FRONTEND_URL')}/reset-password?token=${token}`;
    
    this.logger.log(`Password reset email sent to ${email} with token: ${token}`);
    this.logger.log(`Reset URL: ${resetUrl}`);
    
    // Example implementation with a real email service:
    // await this.emailProvider.send({
    //   to: email,
    //   subject: 'Reset your password',
    //   template: 'password-reset',
    //   context: { resetUrl }
    // });
  }

  async sendWelcomeEmail(email: string, firstName: string): Promise<void> {
    this.logger.log(`Welcome email sent to ${email} for user: ${firstName}`);
    
    // Example implementation with a real email service:
    // await this.emailProvider.send({
    //   to: email,
    //   subject: 'Welcome to our CRM platform!',
    //   template: 'welcome',
    //   context: { firstName }
    // });
  }

  async sendMfaSetupEmail(email: string, backupCodes: string[]): Promise<void> {
    this.logger.log(`MFA setup email sent to ${email}`);
    this.logger.log(`Backup codes: ${backupCodes.join(', ')}`);
    
    // Example implementation with a real email service:
    // await this.emailProvider.send({
    //   to: email,
    //   subject: 'MFA Setup Complete',
    //   template: 'mfa-setup',
    //   context: { backupCodes }
    // });
  }
} 