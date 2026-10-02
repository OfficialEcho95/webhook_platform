import {
  Controller,
  Post,
  Body,
  Param,
  ParseIntPipe,
  Req,
  Get,
  Delete,
} from '@nestjs/common';
import type { Request } from 'express';
import { TenantService } from './tenant.service';
import { CreateTenantDto } from './dto/create-tenant.dto';
import type { AuthenticatedRequest } from '../shared/decorators/apikey.decorator';

@Controller('tenants')
// @UseGuards(AuthGuard('jwt'))

export class TenantController {
  constructor(private readonly tenantService: TenantService) { }

  /**
   * Create a new tenant
   * - Authenticated user becomes the owner
   */
  @Post('create-tenant')
  async createTenant(
    @Body() createTenantDto: CreateTenantDto,
    @Req() req: Request,
  ) {
    if (!req.user || typeof req.user['id'] === 'undefined') {
      throw new Error('User information is missing from request.');
    }
    const ownerId = req.user['id']; // set by JWT strategy

    return this.tenantService.createTenant(createTenantDto, ownerId);
  }

  /**
   * Add a user to a tenant
   * - Only works for non-FREE plans
   */
  @Post(':tenantId/users/:userId')
  async addUserToTenant(
    @Param('tenantId', ParseIntPipe) tenantId: number,
    @Param('userId', ParseIntPipe) userId: number,
  ) {
    return this.tenantService.addUserToTenant(tenantId, userId);
  }

  @Get('tenant-info/mem')
  async getTenantInfo(
    @Req() request: AuthenticatedRequest,
  ) {
    const user = request.user;
    if (!user) {
      throw new Error('User information is missing from request.');
    }
    const tenant = request.context?.tenant;
    if (!tenant) {
      throw new Error('Tenant information is missing from request.');
    }
    const isMember = await this.tenantService.isMemberOfTenant(user.id, tenant.id);
    if (!isMember) {
      throw new Error('User is not a member of this tenant.');
    }
    return this.tenantService.findMembersOfTenant(tenant.id);
  }

  @Get(':tenantId/is-member')
  async isMemberofTenant(@Param('tenantId', ParseIntPipe) tenantId: number,
    @ Req()request: AuthenticatedRequest) {
      const user = request.user;
      if (!user) {
        throw new Error('User information is missing from request.');
      }
      return await this.tenantService.isMemberOfTenant(user.id, tenantId);
  }

  @Delete(':tenantId/users/:userId')
  async removeUserFromTenant(@Param('tenantId', ParseIntPipe) tenantId: number,
    @Param('userId', ParseIntPipe) userId: number) {
    return this.tenantService.removeUserFromTenant(tenantId, userId);
  }


  @Delete(':tenantId')
  async deleteTenant(@Param('tenantId', ParseIntPipe) tenantId: number) {
    return this.tenantService.deleteTenant(tenantId);
  }

  @Get(':tenantId/members')
  async getMembersOfTenant(@Param('tenantId', ParseIntPipe) tenantId: number) {
    return this.tenantService.findMembersOfTenant(tenantId);
  }

  @Post(':tenantId/invite')
  async inviteUserToTenant(@Param('tenantId', ParseIntPipe) tenantId: number,
    @Body('email') email: string, @Req() req: Request) {
    const user = req.user;
    if (!user || typeof user['id'] === 'undefined') {
      throw new Error('User information is missing from request.');
    }
    const invitedBy = user['id'];
    return this.tenantService.inviteUserToTenant(tenantId, email, invitedBy);
  }

  @Post('accept-invite/:userId/:token')
  async acceptTenantInvitation(@Param('token') token: string,
    @Param('userId', ParseIntPipe) userId: number) {
    return this.tenantService.acceptTenantInvitation(token, userId);
  }
}