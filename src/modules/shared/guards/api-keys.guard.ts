import {
  Injectable,
  CanActivate,
  ExecutionContext,
  BadRequestException,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiKeyService } from '../../api-keys/api-key.service';
import { Reflector } from '@nestjs/core';
import { API_KEY_ONLY, AuthenticatedRequest } from '../decorators/apikey.decorator';
import { IS_PUBLIC_KEY } from '../decorators/public.decorators';

@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(
    private readonly apiKeyService: ApiKeyService,
    private readonly reflector: Reflector
  ) { }


  async canActivate(context: ExecutionContext): Promise<boolean> {

    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    const rawKey = request.headers['x-api-key'];

    if (!rawKey) {
      throw new BadRequestException('API key missing');
    }

    if (Array.isArray(rawKey)) {
      throw new BadRequestException('Invalid API key header');
    }

    // Validate + resolve full identity
    const apiKey = await this.apiKeyService.validateKey(rawKey);

    if (!apiKey) {
      throw new UnauthorizedException('Invalid API key');
    }

    // 🧠 ATTACH CONTEXT
    request.context = {
      ...request.context,
      apiKey,
      tenant: apiKey.tenantEntity,
      plan: apiKey.tenantEntity?.plan,
    };

    return true;
  }
}