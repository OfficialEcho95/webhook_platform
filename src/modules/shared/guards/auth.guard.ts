import {
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthGuard as PassportAuthGuard } from '@nestjs/passport';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../decorators/public.decorators';
import { API_KEY_ONLY, AuthenticatedRequest } from '../decorators/apikey.decorator';

@Injectable()
export class AuthGuard extends PassportAuthGuard('jwt') {
  constructor(private readonly reflector: Reflector) {
    super();
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(
      IS_PUBLIC_KEY,
      [context.getHandler(), context.getClass()],
    );

    const apiKeyOnly = this.reflector.getAllAndOverride<boolean>(
      API_KEY_ONLY,
      [context.getHandler(), context.getClass()],
    );

    if (apiKeyOnly) {
      return true;
    }

    if (isPublic) {
      return true;
    }

    const authenticated = await super.canActivate(context);
    if (!authenticated) {
      throw new UnauthorizedException('Authentication required');
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = request.user;

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    request.context = { user, ...request.context };

    return true;
  }
}
