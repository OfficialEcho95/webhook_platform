import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Delivery } from './delivery.entity';
import { DeliveryService } from './delivery.service';
import { BullModule } from "@nestjs/bullmq";
import { DeliveryController } from './delivery.controller';
import { Destination } from '../destinations/destination.entity';
import { DeliveryProcessor } from './delivery.worker';

@Module({
  imports: [TypeOrmModule.forFeature([Delivery, Destination]),
  BullModule.registerQueue({ name: 'delivery-queue' })],
  providers: [DeliveryService, DeliveryProcessor],
  controllers: [DeliveryController],
  exports: [
    DeliveryService,
    TypeOrmModule,
  ],
})
export class DeliveryModule { }
