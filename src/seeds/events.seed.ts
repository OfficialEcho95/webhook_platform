import { Injectable, Logger } from '@nestjs/common';
import { faker } from '@faker-js/faker';

import { EventService } from 'src/modules/events/event.service';
import { EVENT_REGISTRY } from 'src/modules/events/event.registry';

import { EventEntity } from 'src/modules/events/event.entity';
import { TenantEntity } from 'src/modules/tenants/tenant.entity';
import { UserEntity } from 'src/modules/users/user.entity';
import { Destination } from 'src/modules/destinations/destination.entity';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';

@Injectable()
export class EventsSeeder {
    private readonly logger = new Logger(EventsSeeder.name);

    constructor(
        private readonly eventService: EventService,
        @InjectRepository(UserEntity)
  private readonly userRepo: Repository<UserEntity>,
    ) { }

    async seed(
        tenants: TenantEntity[],
        users: UserEntity[],
        destinations: Destination[],
    ): Promise<EventEntity[]> {
        this.logger.log('Creating events...');

        const events: EventEntity[] = [];

        /**
         * Pull every seedable event from the registry.
         */
        const eventTypes = Object.entries(EVENT_REGISTRY)
            .filter(([name]) => !name.startsWith('SYSTEM.'))
            .map(([name]) => name);

        this.logger.log(`Registry contains ${eventTypes.length} event types.`,);


        for (const tenant of tenants) {
            this.logger.log(`Processing tenant ${tenant.id}`);
            const tenantUsers = await this.userRepo.find({
                where: {
                    currentTenantId: tenant.id,
                },
            });

            this.logger.log(
                `Tenant ${tenant.id}: ${tenantUsers.length} users`,
            );

            const tenantDestinations = destinations.filter(
                destination => destination.tenantId === tenant.id,
            );

            if (!tenantUsers.length) {
                this.logger.log(
                    `Tenant ${tenant.id}: ${tenantUsers.length} users`,
                );
                continue;
            }

            const numberOfEvents = faker.number.int({
                min: 25,
                max: 80,
            });

            this.logger.log(
                `Creating ${numberOfEvents} events for tenant ${tenant.id}`,
            );

            for (let i = 0; i < numberOfEvents; i++) {

                this.logger.log(`Loop ${i}`);

                const actor =
                    faker.helpers.arrayElement(tenantUsers);

                const destination =
                    tenantDestinations.length
                        ? faker.helpers.arrayElement(
                            tenantDestinations,
                        )
                        : undefined;

                const eventType =
                    faker.helpers.arrayElement(eventTypes);

                try {
                    const payload =
                        this.buildPayload(
                            eventType,
                            tenant,
                            actor,
                            destination,
                        );

                    /**
                     * Skip events we don't yet know how to build.
                     */
                    if (!payload) {
                        continue;
                    }

                    const event =
                        await this.eventService.logEvent(
                            tenant.id,
                            eventType,
                            payload,
                            actor.id,
                            {
                                correlationId:
                                    faker.string.uuid(),

                                idempotencyKey:
                                    faker.string.uuid(),

                                metadata: {
                                    source: 'seed',
                                },
                            },
                        );

                    events.push(event);

                } catch (err: any) {
                    this.logger.error(
                        `${eventType}: ${err.message}`,
                    );
                    this.logger.warn(`Skipped ${eventType}`);

                    console.log("Error:", err)
                }
            }
        }

        this.logger.log(
            `Created ${events.length} events.`,
        );

        return events;
    }

    /**
     * Build payloads.
     *
     * This should mirror EVENT_REGISTRY.validate()
     */
    private buildPayload(
        eventType: string,
        tenant: TenantEntity,
        actor: UserEntity,
        destination?: Destination,
    ): Record<string, any> | null {
        switch (eventType) {

            /**
             * ======================
             * USER
             * ======================
             */

            case 'USER.CREATED':
                return {
                    userId: actor.id,
                    firstname: actor.firstname,
                    lastname: actor.lastname,
                    email: actor.email,
                };

            case 'USER.UPDATED':
                return {
                    userId: actor.id,
                    changes: faker.helpers.arrayElements(
                        [
                            'firstname',
                            'lastname',
                            'phone',
                        ],
                        {
                            min: 1,
                            max: 2,
                        },
                    ),
                };

            case 'USER.DELETED':
                return {
                    userId: actor.id,
                    email: actor.email,
                };

            /**
             * ======================
             * TENANT
             * ======================
             */

            case 'TENANT.CREATED':
                return {
                    tenantId: tenant.id,
                    ownerId: tenant.ownerId,
                    name: tenant.name,
                };

            case 'TENANT.UPDATED':
                return {
                    tenantId: tenant.id,
                    changes: ['name'],
                };

            case 'TENANT.USER_ADDED':
                return {
                    tenantId: tenant.id,
                    userId: actor.id,
                };

            case 'TENANT.USER_REMOVED':
                return {
                    tenantId: tenant.id,
                    userId: actor.id,
                };

            /**
             * ======================
             * DESTINATION
             * ======================
             */

            case 'DESTINATION.CREATED':
                if (!destination) return null;

                return {
                    destinationId: destination.id,
                    url: destination.url,
                    name: destination.name,
                    eventTypes:
                        destination.eventTypes,
                };

            case 'DESTINATION.UPDATED':
                if (!destination) return null;

                return {
                    destinationId: destination.id,
                    changes: ['url'],
                };

            case 'DESTINATION.PAUSED':
                if (!destination) return null;

                return {
                    destinationId: destination.id,
                    reason:
                        'Too many failed deliveries',
                };

            case 'DESTINATION.RESUMED':
                if (!destination) return null;

                return {
                    destinationId: destination.id,
                };

            /**
             * ======================
             * PAYMENT
             * ======================
             */

            case 'PAYMENT.INITIATED':
                return {
                    paymentId:
                        faker.number.int(),
                    amount:
                        faker.number.int({
                            min: 5000,
                            max: 100000,
                        }),
                    currency: 'NGN',
                    plan: tenant.plan,
                };

            case 'PAYMENT.VERIFIED':
                return {
                    paymentId:
                        faker.number.int(),
                    amount:
                        faker.number.int({
                            min: 5000,
                            max: 100000,
                        }),
                    reference:
                        faker.string.alphanumeric(
                            16,
                        ),
                };

            case 'PAYMENT.FAILED':
                return {
                    paymentId:
                        faker.number.int(),
                    reason:
                        faker.helpers.arrayElement([
                            'Gateway timeout',
                            'Card declined',
                            'Insufficient funds',
                        ]),
                };

            /**
             * Unknown event.
             */
            default:
                return null;
        }
    }
}