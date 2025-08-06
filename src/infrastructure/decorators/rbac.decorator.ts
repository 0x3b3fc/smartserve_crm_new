import { SetMetadata } from '@nestjs/common';
import { RbacMetadata } from '../guards/rbac.guard';

export const Rbac = (resource: string, scope: string) =>
  SetMetadata<RbacMetadata>('rbac', { resource, scope }); 