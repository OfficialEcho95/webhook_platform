import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventEntity } from './event.entity';
import { EventRepository } from './event.repository';
import { EventService } from './event.service';
import { EventFanoutService } from './event.event-fanout.service';
import { DestinationModule } from '../destinations/destination.module';
import { RedisServer } from 'redisServer';
import { DeliveryModule } from '../deliveries/delivery.module';
import { BullModule } from '@nestjs/bullmq';
import { ReplaySchedulerService } from './cron.replayScheduler';
import { EventFailure } from './eventFailure.entity';
import { DestinationService } from '../destinations/destination.service';
import { EventController } from './event.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([EventEntity]),
    TypeOrmModule.forFeature([EventFailure]),
    // DestinationModule,
    DeliveryModule,
    BullModule.registerQueue({ name: 'event-replay' }),
    BullModule.registerQueue({ name: 'delivery-queue' }),
  ],
  controllers: [EventController],
  providers: [EventService, EventRepository,
    EventFanoutService, RedisServer,
    ReplaySchedulerService, DestinationService
  ],
  exports: [EventService], // So other modules can use it
})
export class EventModule { }
