import { Controller, Post, Body, Get, Param, Req, Headers, ParseIntPipe, BadRequestException } from '@nestjs/common';
import { DestinationService } from '../destinations/destination.service';
import { Request } from 'express';
import { WebhookVerifierService } from './webhook-verifier.service';
import type { AuthenticatedRequest } from '../shared/decorators/apikey.decorator';
import { EventService } from '../events/event.service';


@Controller('destinations')
export class DestinationController {
  constructor(private readonly destinationService: DestinationService,
    private readonly webhookVerifier: WebhookVerifierService,
    private readonly eventService: EventService
  ) { }

  @Post()
  create(@Body() body: any) {
    return this.destinationService.create(body);
  }

  @Get('tenant/:tenantId/event/:eventType')
  findForEvent(
    @Param('tenantId') tenantId: number,
    @Param('eventType') eventType: string,
  ) {
    return this.destinationService.findActiveForEvent(
      tenantId,
      eventType,
    );
  }


  @Post(':destinationId/rotate-secret')
  rotateSecret(
    @Param('destinationId', ParseIntPipe) destinationId: number,
    @Req() req: AuthenticatedRequest
  ) {
    const tenant = req.context?.tenant;
    if (!tenant) {
      throw new BadRequestException('Tenant Information is missing from request')
    }
    return this.destinationService.rotateSecret(
      tenant.id,
      destinationId
    );
  }

  @Post(':destinationId/test')
  async testDestination(
    @Param('destinationId', ParseIntPipe) destinationId: number,
    @Req() request: AuthenticatedRequest,
  ) {
    const tenant = request.context?.tenant;

    if (!tenant) {
      throw new BadRequestException(
        'Tenant information is missing from request context',
      );
    }

    return this.eventService.testDestination(
      tenant.id,
      destinationId,
    );
  }
}
