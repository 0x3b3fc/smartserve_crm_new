import { Inject } from '@nestjs/common';

// Injection token for tenant database connection
export const TENANT_CONNECTION = 'TENANT_CONNECTION';

/**
 * Decorator to inject the tenant's database connection
 * from the context created by the TenantManager
 */
export function InjectTenantConnection() {
  return Inject(TENANT_CONNECTION);
}
