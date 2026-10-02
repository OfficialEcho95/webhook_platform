import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { EventEntity } from './event.entity';
import { DestinationService } from '../destinations/destination.service';
import { DeliveryService } from '../deliveries/delivery.service';


@Injectable()
export class EventFanoutService {
  constructor(
    private readonly destinationService: DestinationService,
    private readonly deliveryService: DeliveryService,
    @InjectQueue('delivery-queue') private readonly deliveryQueue: Queue,
  ) {}

  async fanout(
    event: EventEntity,
    destinationIds?: number[],
  ): Promise<void> {
    const subscribedDestinations =
      await this.destinationService.findActiveForEvent(
        event.tenantId,
        event.eventType,
      );

    const destinations = destinationIds?.length
      ? subscribedDestinations.filter((d) =>
          destinationIds.includes(d.id),
        )
      : subscribedDestinations;

    if (!destinations.length) {
      return;
    }

    await Promise.all(
      destinations.map(async (destination) => {
        const delivery = await this.deliveryService.create(
          event.id,
          destination.id,
        );

        await this.deliveryQueue.add(
          'process-delivery',
          {
            deliveryId: delivery.id,
          },
          {
            jobId: `delivery:${delivery.id}`,
            attempts: destination.maxRetries,
            backoff: {
              type: 'fixed',
              delay:
                destination.retryDelaySeconds * 1000,
            },
            removeOnComplete: 1000,
            removeOnFail: 5000,
          },
        );
      }),
    );
  }
}