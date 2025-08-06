import { Injectable, Scope, Inject } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { REQUEST } from '@nestjs/core';
import { Request } from 'express';
import { ICorporateRequest } from '../common/interfaces/Corporate-request.interface';
import { TenantService } from '../common/decorators/tenant-service.decorator';
import { corporateRequestKey } from '../common/constant/current-corporate.constant';

// Custom class for event emitter context
export class EventEmitterContext {
  static readonly className = 'EventEmitterContext';

  constructor(
    public readonly eventName: string,
    public readonly payload: any,
    public readonly subdomain: string,
  ) {}
}

@TenantService()
export class ContextualEventEmitterService {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    @Inject(REQUEST) private readonly request: Request,
  ) {}

  emit(event: string, payload: any) {
    const corporateData: ICorporateRequest =
      this.request[corporateRequestKey] ??
      (this.request as any).data[corporateRequestKey];
    const eventContext = new EventEmitterContext(
      event,
      payload,
      corporateData?.subdomain,
    );

    this.eventEmitter.emit(event, eventContext);
  }

  async emitAsync(event: string, payload: any) {
    const corporateData: ICorporateRequest =
      this.request[corporateRequestKey] ??
      (this.request as any).data[corporateRequestKey];
    const eventContext = new EventEmitterContext(
      event,
      payload,
      corporateData?.subdomain,
    );

    const ACKs = await this.eventEmitter.emitAsync(event, eventContext);

    for (const ack of ACKs) {
      if (ack === undefined || ack === null || ack === false) {
        throw new Error(
          `Failed to fully emit event ${event} with payload ${JSON.stringify(payload)} with acknowledgements ${JSON.stringify(ACKs)}`,
        );
      }
    }

    return ACKs;
  }
}
