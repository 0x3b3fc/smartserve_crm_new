import { Injectable, LoggerService as NestLoggerService } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class LoggerService implements NestLoggerService {
  private readonly logger: NestLoggerService;

  constructor(private readonly configService: ConfigService) {
    this.logger = new (require('@nestjs/common').Logger)();
  }

  log(message: any, context?: string) {
    this.logger.log(message, context);
  }

  error(message: any, trace?: string, context?: string) {
    this.logger.error(message, trace, context);
  }

  warn(message: any, context?: string) {
    this.logger.warn(message, context);
  }

  debug(message: any, context?: string) {
    this.logger.debug(message, context);
  }

  verbose(message: any, context?: string) {
    this.logger.verbose(message, context);
  }

  // Custom methods for business logging
  logUserAction(userId: string, action: string, details?: any) {
    this.log(`User ${userId} performed action: ${action}`, 'UserAction');
    if (details) {
      this.debug(details, 'UserAction');
    }
  }

  logAuditEvent(event: string, userId?: string, details?: any) {
    const message = userId 
      ? `Audit Event: ${event} by user ${userId}`
      : `Audit Event: ${event}`;
    
    this.log(message, 'Audit');
    if (details) {
      this.debug(details, 'Audit');
    }
  }

  logSecurityEvent(event: string, details?: any) {
    this.warn(`Security Event: ${event}`, 'Security');
    if (details) {
      this.debug(details, 'Security');
    }
  }

  logPerformance(operation: string, duration: number, context?: string) {
    this.log(`Performance: ${operation} took ${duration}ms`, context || 'Performance');
  }
} 