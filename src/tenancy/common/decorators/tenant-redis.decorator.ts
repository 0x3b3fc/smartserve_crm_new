import { Inject } from '@nestjs/common';

// Injection token for tenant Redis client
export const TENANT_REDIS = 'TENANT_REDIS';

/**
 * Decorator to inject the tenant's Redis client
 * from the context created by the TenantManager
 */
export function InjectTenantRedis() {
  return Inject(TENANT_REDIS);
}
