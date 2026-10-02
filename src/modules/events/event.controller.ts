import { Controller, Get, Param, Query, Post, Req, ParseIntPipe } from '@nestjs/common';
import { EventService } from './event.service';
import { BadRequestException } from '@nestjs/common';
import { EventEntity } from './event.entity';
import type { AuthenticatedRequest } from '../shared/decorators/apikey.decorator';

@Controller('events')
export class EventController {
  constructor(private readonly eventService: EventService) { }

  // Get all events for a tenant
  @Get('tenant/:tenantId')
  async getTenantEvents(
    @Param('tenantId') tenantId: number,
    @Query('limit') limit?: number,
  ): Promise<EventEntity[]> {
    return this.eventService.getTenantEvents(tenantId, limit);
  }

  // Get a specific event by ID
  @Get(':eventId')
  async getEventById(@Param('eventId') eventId: string): Promise<EventEntity> {
    return this.eventService.getEventById(eventId);
  }


  @Post('test-event/:destinationId')
  async createTestEvent(
    @Param('destinationId', ParseIntPipe) destinationId: number,
    @Req() request: AuthenticatedRequest,
  ) {
    const tenant = request.context?.tenant;

    if (!tenant) {
      throw new BadRequestException(
        'Tenant information is missing from request context',
      );
    }

    console.log("User context: ", request.context?.user?.id)
    console.log("User: ", request.user?.id)

    return this.eventService.logEvent(
      tenant.id,
      'TEST.WEBHOOK',
      {
        destinationId: String(destinationId),
        tenantId: String(tenant.id),
      },
      request.user?.id,
      {
        destinationIds: [destinationId],
        correlationId: `test-webhook-${destinationId}`,
      },
    );
  }

}
