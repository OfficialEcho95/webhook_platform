import { Request } from 'express';
import { ApiKey } from '../../../modules/api-keys/api-key.entity';
import { TenantEntity, TenantPlan } from '../../../modules/tenants/tenant.entity';
import { SetMetadata } from '@nestjs/common';
import { UserEntity } from 'src/modules/users/user.entity';

export interface AuthenticatedRequest extends Request {
  user?: UserEntity;
  context?: RequestContext;
}

export type RequestContext = {
  user?: UserEntity,
  apiKey?: ApiKey;
  tenant?: TenantEntity;
  plan?: TenantPlan;
};


export const API_KEY_ONLY = 'apiKeyOnly';
export const ApiKeyOnly = () => SetMetadata(API_KEY_ONLY, true);