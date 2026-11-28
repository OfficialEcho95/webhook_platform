import { Injectable, Logger, BadRequestException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { Repository, EntityManager } from 'typeorm';
import { ApiKey, ApiKeyType } from './api-key.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash, randomBytes } from 'crypto';
import { RedisServer } from 'redisServer';
import { TenantEntity, TenantPlan } from '../tenants/tenant.entity';




/***
* Bear in mind that the monitoring of the subscription duration to enforce key revocation
* upon subscription expiry has not been implemented anywhere. 
* And that is a critical part of the system that needs to be addressed in the future.
*/


@Injectable()
export class ApiKeyService {
  private readonly logger = new Logger(ApiKeyService.name);

  constructor(
    @InjectRepository(ApiKey) private apiKeyRepo: Repository<ApiKey>,
    private readonly redisServer: RedisServer,
  ) { }

  private hashKey(key: string): string {
    return createHash('sha256').update(key).digest('hex');
  }

  async createTestAPIkey(tenantId: number): Promise<{ apiKey: ApiKey; rawKey: string }> {
    const rawKey = `sk_test_${randomBytes(32).toString('hex')}`;
    const hashedKey = this.hashKey(rawKey);

    const key = this.apiKeyRepo.create({
      tenantId,
      key: hashedKey,
      description: 'Test API Key (Limited to 4 requests/day)',
      active: true,
      type: ApiKeyType.TEST,
    });

    const savedKey = await this.apiKeyRepo.save(key);
    return { apiKey: savedKey, rawKey };
  }


  /**
   *  This method creates a new API key for a premium registered tenant. 
   */
  async createApiKey(tenantId: number, description?: string, manager?: EntityManager): Promise<{ rawKey: string; apiKey: ApiKey }> {
    const rawKey = `sk_live_${randomBytes(32).toString('hex')}`;
    const hashedKey = this.hashKey(rawKey); // 64-character key

    const repo = manager ? manager.getRepository(ApiKey) : this.apiKeyRepo;
    const apiKey = repo.create({
      tenantId,
      key: hashedKey,
      description,
      active: true,
      type: ApiKeyType.LIVE,
    });

    const savedKey = await repo.save(apiKey);
    this.logger.log(`API key created for tenant = ${tenantId} ${savedKey.key}`);
    return { rawKey, apiKey: savedKey };
  }

  getPlan(tenant: TenantEntity): TenantPlan {
    return tenant.plan;
  }

  assertTenantActive(apiKey: ApiKey) {
    const tenant = apiKey.tenantEntity;

    if (tenant.status !== 'active') {
      throw new UnauthorizedException('Tenant is inactive');
    }
  }

  /**
   * validation happens in the api key guard
   * rates are enforced in the rate interceptor 
   */
  async validateKey(rawKey: string): Promise<ApiKey> {
    return this.resolveApiKey(rawKey);
  }

  private async resolveApiKey(rawKey: string): Promise<ApiKey> {
    const hashedKey = this.hashKey(rawKey);

    const apiKey = await this.apiKeyRepo.findOne({
      where: {
        key: hashedKey,
        active: true,
      },
      relations: ['tenantEntity'],
    });

    console.log('resolveApiKey: apiKey found:', !!apiKey);

    if (!apiKey) {
      throw new UnauthorizedException('Invalid API Key');
    }

    return apiKey;
  }


  async revokeTestApiKey(tenantId: number, manager?: EntityManager): Promise<void> {
    const repo = manager ? manager.getRepository(ApiKey) : this.apiKeyRepo;
    
    const testKey = await repo.findOne({
      where: {
        tenantId,
        type: ApiKeyType.TEST,
        active: true,
        description: 'Test API Key (Limited to 4 requests/day)',
      },
    });

    if (!testKey) {
      return;
    }

    testKey.active = false;
    testKey.revokedAt = new Date();

    await repo.save(testKey);
  }

  async revokeApiKey(tenantId: number): Promise<void> {
    const result = await this.apiKeyRepo.update({ tenantId, active: true }, {
      active: false,
      revokedAt: new Date(),
    });

    // If no rows were affected, the API key was not found
    if (!result.affected) {
      throw new NotFoundException('API key not found');
    }
    this.logger.log(`Revoked API key for tenant ${tenantId}`);
  }

  async revokeTenantKeys(tenantId: number): Promise<void> {
    const result = await this.apiKeyRepo.update(
      { tenantId, active: true },
      {
        active: false,
        revokedAt: new Date(),
      },
    );

    this.logger.warn(`Revoked all API keys for tenant ${tenantId}`);
  }

  async getTenantKeys(tenantId: number): Promise<ApiKey[]> {
    return this.apiKeyRepo.find({ where: { tenantId } });
  }


  async rotateApiKey(tenantId: number): Promise<{
    message: string;
    rawKey: string;
    apiKey: ApiKey;
  }> {
    // 1. Find the current active LIVE API key
    const currentKey = await this.apiKeyRepo.findOne({
      where: {
        tenantId,
        type: ApiKeyType.LIVE,
        active: true,
      },
    });

    console.log("------ Rotating API Key ---");
    console.log('Rotating API key for tenant:', tenantId);
    console.log('Current active API key:', currentKey);   

    // 2. Revoke the current key
    if (currentKey) {
      currentKey.active = false;
      currentKey.revokedAt = new Date();

      await this.apiKeyRepo.save(currentKey);
    }

    // 3. Generate a completely new API key
    const rawKey = `sk_live_${randomBytes(32).toString('hex')}`;

    // 4. Hash the new key before storing it
    const hashedKey = this.hashKey(rawKey);

    // 5. Create the new database record
    const newApiKey = this.apiKeyRepo.create({
      tenantId,
      key: hashedKey,
      type: ApiKeyType.LIVE,
      active: true,
      description: 'Rotated live API key',
    });

    // 6. Save the hashed key
    const savedKey = await this.apiKeyRepo.save(newApiKey);

    // 7. Return the raw key ONCE
    return {
      message: 'API key rotated successfully',
      rawKey,
      apiKey: savedKey,
    };
  }
}
