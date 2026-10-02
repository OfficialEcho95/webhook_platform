import { Controller, Post, Delete, Get, Param, Body, ParseIntPipe, Req } from '@nestjs/common';
import { ApiKeyService } from './api-key.service';
import { ApiKey } from './api-key.entity';
import { ApiKeyOnly } from '../shared/decorators/apikey.decorator';
import { Public } from '../shared/guards/roles.guard';

@ApiKeyOnly()

@Controller('api-keys')
export class ApiKeyController {
  constructor(private readonly apiKeyService: ApiKeyService) { }

  // Create a new API key
  @Post()
  async createKey(@Body('tenantId') tenantId: number, 
  @Body('description') description?: string) {
    return this.apiKeyService.createApiKey(tenantId, description);
  }

  // Revoke a key
  @Delete(':id')
  async revokeKey(@Param('id', ParseIntPipe) id: number) {
    return this.apiKeyService.revokeApiKey(ApiKey[id]);
  }

  // List tenant keys
  @Get(':tenantId')
  async listKeys(@Param('tenantId', ParseIntPipe) tenantId: number) {
    return this.apiKeyService.getTenantKeys(tenantId);
  }


  @Get('tenant/:tenantId')
  async getApiKey(@Param('tenantId', ParseIntPipe) tenantId: number) {
    return this.apiKeyService.getTenantKeys(tenantId);
  }

  
  @Public()
  @Post('tenant/:tenantId/rotate')
  async rotateApiKey(
    @Param('tenantId', ParseIntPipe) tenantId: number
  ) {
    return this.apiKeyService.rotateApiKey(tenantId);
  }

  
  @Post('validate/')
  async validateKey(
    @Body('key') key: string
  ) {
    return this.apiKeyService.validateKey(key);
  }
}
