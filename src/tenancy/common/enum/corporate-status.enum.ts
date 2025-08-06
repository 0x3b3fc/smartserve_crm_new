/**
 * Enum representing the status of a tenant/corporate entity
 */
export enum CorporateStatus {
  /**
   * Tenant is active and available for use
   */
  ACTIVE = 1,

  /**
   * Tenant is on hold and not available for requests
   */
  HOLD = 0,
}
