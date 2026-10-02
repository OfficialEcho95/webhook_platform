import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../decorators/public.decorators';
import { SKIP_TENANT_KEY } from '../decorators/skip-tenant.decorator';
import { AuthenticatedRequest } from '../decorators/apikey.decorator';
import { UserEntity } from '../../users/user.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TenantService } from 'src/modules/tenants/tenant.service';


@Injectable()
export class TenantGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private tenantService: TenantService,
  ) { }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // allow public routes
    const isPublic = this.reflector.getAllAndOverride<boolean>(
      IS_PUBLIC_KEY,
      [context.getHandler(), context.getClass()],
    );

    const isSkipped = this.reflector.getAllAndOverride<boolean>(
      SKIP_TENANT_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (isPublic || isSkipped) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    // CRITICAL: identity MUST already exist from ApiKeyGuard
    const authenticatedUser = request.user;
    const tenant = request.context?.tenant;
    
    if (!authenticatedUser) {
      throw new UnauthorizedException(
        'Authenticated user not found',
      );
    }

    if (!tenant) {
      throw new ForbiddenException(
        'Tenant context missing. ApiKeyGuard must run before TenantGuard.',
      );
    }

    if (tenant.status !== 'active') {
      throw new ForbiddenException('Tenant account is inactive or suspended');
    }

    const isMember = await this.tenantService.isMemberOfTenant(
      authenticatedUser.id, tenant.id);
      if (!isMember) {
      throw new ForbiddenException('User does not belong to this tenant');
    }

    return true;
  }
}