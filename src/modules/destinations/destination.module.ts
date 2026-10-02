import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Destination } from '../destinations/destination.entity';
import { DestinationService } from '../destinations/destination.service';
import { DestinationController } from '../destinations/destination.controller';
import { BullModule } from "@nestjs/bullmq";
import { WebhookTestController } from './webhook-dummy.controller';
import { WebhookVerifierService } from './webhook-verifier.service';
import { EventModule } from '../events/event.module';
import { EventService } from '../events/event.service';
import { TestWebhookController } from './webhook-test-receiver';


@Module({
  imports: [TypeOrmModule.forFeature([Destination],),
  EventModule,
  BullModule.registerQueue({ name: 'delivery-queue' })],
  providers: [DestinationService, WebhookVerifierService],
  controllers: [DestinationController, WebhookTestController, TestWebhookController],
  exports: [DestinationService],
})
export class DestinationModule { }
