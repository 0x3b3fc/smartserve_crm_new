import { Inject } from '@nestjs/common';

// Injection token for current corporate/tenant data
export const CURRENT_CORPORATE = 'CURRENT_CORPORATE';

/**
 * Decorator to inject the current tenant's data
 * from the context created by the TenantManager
 */
export function InjectCurrentCorporate() {
  return Inject(CURRENT_CORPORATE);
}
