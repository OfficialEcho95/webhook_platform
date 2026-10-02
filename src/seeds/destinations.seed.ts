import { Injectable, Logger } from '@nestjs/common';
import { faker } from '@faker-js/faker';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Destination } from 'src/modules/destinations/destination.entity';
import { TenantEntity, TenantPlan } from 'src/modules/tenants/tenant.entity';
import { DestinationService } from 'src/modules/destinations/destination.service';

@Injectable()
export class DestinationsSeeder {
  private readonly logger = new Logger(
    DestinationsSeeder.name,
  );

  /**
   * Keep this list aligned with your Event Registry
   */
  private readonly EVENT_TYPES = [
    'USER.CREATED',
    'USER.UPDATED',

    'TENANT.CREATED',
    'TENANT.USER_ADDED',
    'TENANT.USER_REMOVED',

    'DESTINATION.CREATED',
    'DESTINATION.UPDATED',
    'DESTINATION.PAUSED',
    'DESTINATION.RESUMED',

    'PAYMENT.INITIATED',
    'PAYMENT.VERIFIED',
    'PAYMENT.FAILED',

    'DELIVERY.SUCCEEDED',
    'DELIVERY.FAILED',
    'DELIVERY.RETRYING',
  ];

  constructor(
    private readonly destinationService: DestinationService,

    @InjectRepository(Destination)
    private readonly destinationRepo: Repository<Destination>,
  ) {}

  async seed(
    tenants: TenantEntity[],
  ): Promise<Destination[]> {
    this.logger.log('Creating destinations...');

    const destinations: Destination[] = [];

    for (const tenant of tenants) {
      let destinationCount = 1;

      switch (tenant.plan) {
        case TenantPlan.PRO:
          destinationCount = faker.number.int({
            min: 2,
            max: 5,
          });
          break;

        case TenantPlan.ENTERPRISE:
          destinationCount = faker.number.int({
            min: 5,
            max: 10,
          });
          break;

        default:
          destinationCount = 1;
      }

      for (let i = 0; i < destinationCount; i++) {
        const subscribedEvents =
          faker.helpers.arrayElements(
            this.EVENT_TYPES,
            faker.number.int({
              min: 2,
              max: 6,
            }),
          );

        const destination =
          await this.destinationService.create({
            tenantId: tenant.id,

            name: faker.helpers.arrayElement([
              'Production',
              'CRM',
              'Billing',
              'ERP',
              'Inventory',
              'Payments',
              'Marketing',
              'Slack',
              'QA',
              'Staging',
            ]),

            url: `${faker.internet.url()}/webhooks`,

            eventTypes: subscribedEvents,

            headers:
              faker.datatype.boolean(0.5)
                ? {
                    Authorization: `Bearer ${faker.string.alphanumeric(
                      40,
                    )}`,
                    'X-Client':
                      faker.company.name(),
                  }
                : undefined,

            maxRetries:
              faker.helpers.arrayElement([
                3,
                5,
                7,
              ]),

            retryDelaySeconds:
              faker.helpers.arrayElement([
                30,
                60,
                120,
                300,
              ]),
          });

        /**
         * 10% paused
         */
        if (faker.number.int({ min: 1, max: 100 }) <= 10) {
          destination.pausedAt =
            faker.date.recent({
              days: 7,
            });
        }

        /**
         * 3% disabled
         */
        if (faker.number.int({ min: 1, max: 100 }) <= 3) {
          destination.isActive = false;
        }

        await this.destinationRepo.save(
          destination,
        );

        destinations.push(destination);
      }
    }

    this.logger.log(
      `Created ${destinations.length} destinations.`,
    );

    return destinations;
  }
}