import {
    BadRequestException, CallHandler,
    ExecutionContext, Injectable, NestInterceptor
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { RedisServer } from "redisServer";
import { TenantPlan } from "../../../modules/tenants/tenant.entity";
import { AuthenticatedRequest } from "../decorators/apikey.decorator";
import { SKIP_RATE_LIMIT } from "../decorators/skip-rate-limit.decorator";

const PLAN_LIMITS = {
    [TenantPlan.FREE]: 4,
    [TenantPlan.PRO]: 5000,
    [TenantPlan.ENTERPRISE]: -1,
};

@Injectable()
export class RateLimitInterceptor implements NestInterceptor {
    constructor(
        private readonly redis: RedisServer,
        private readonly reflector: Reflector
    ) { }

    async intercept(context: ExecutionContext, next: CallHandler) {
        const skip = this.reflector.getAllAndOverride<boolean>(
            SKIP_RATE_LIMIT, [
            context.getHandler(),
            context.getClass()
        ]);
        if (skip) {
            return next.handle();
        }
        const req = context.switchToHttp().getRequest<AuthenticatedRequest>();

        const ctx = req.context; // from guard
        if (ctx?.plan === undefined || ctx?.apiKey === undefined) {
            throw new BadRequestException('Tenant plan or API key is missing in request context');
        }
        const apiKeyId = ctx.apiKey.id;
        const plan = ctx.plan;

        const limit = PLAN_LIMITS[plan];

        if (limit !== -1) {
            await this.check(apiKeyId, limit);
        }
        return next.handle();
    }

    private async check(apiKeyId: number, limit: number) {
        const redis = this.redis.getConnection();

        const today = new Date().toISOString().split('T')[0];
        const key = `ratelimit:${today}:${apiKeyId}`;

        const usage = await redis.incr(key);

        if (usage === 1) {
            await redis.expire(key, 86400);
        }

        if (usage > limit) {
            throw new BadRequestException('Rate limit exceeded');
        }
    }
}
