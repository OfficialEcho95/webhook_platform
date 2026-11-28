import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Destination } from '../destinations/destination.entity';
import { randomBytes } from 'crypto';
import { Queue } from 'bullmq';
import { InjectQueue } from '@nestjs/bullmq';

@Injectable()
export class DestinationService {
  constructor(
    @InjectRepository(Destination)
    private readonly destinationRepo: Repository<Destination>,
    @InjectQueue('delivery-queue') private readonly webhookQueue: Queue
  ) { }

  private generateSecret(): string {
    return `whsec_${randomBytes(32).toString('hex')}`;
  }

  async create(data: Partial<Destination>): Promise<Destination> {
    if (!data.secret) {
      data.secret = this.generateSecret();
    }
    const destination = this.destinationRepo.create(data);
    return this.destinationRepo.save(destination);
  }


  async rotateSecret(tenantId: number, destinationId: number): 
          Promise<{ secret: string }> {
    const destination = await this.destinationRepo.findOne({
      where: {
        id: destinationId,
        tenantId,
      }
    })
    if (!destination) {
      throw new Error(`Destination not found`);
    }
    const newSecret = this.generateSecret();
    destination.secret = newSecret;
    await this.destinationRepo.save(destination);
    return {
      secret: newSecret,
    }
  } 

  async findActiveForEvent(
    tenantId: number,
    eventType: string,
  ): Promise<Destination[]> {
    const destinations = await this.destinationRepo.find({
      where: {
        tenantId,
        isActive: true,
      }
    });

    return destinations.filter(destination =>
      destination.eventTypes.includes(eventType),
    );
  }

  async disable(id: number): Promise<void> {
    await this.destinationRepo.update(id, { isActive: false });
  }

  async pause(id: number): Promise<void> {
    await this.destinationRepo.update(id, {
      pausedAt: new Date(),
    });
  }

  async resume(id: number): Promise<void> {
    await this.destinationRepo.update(id, {
      pausedAt: new Date(0), // set to epoch to indicate resumed
    });
  }

  async findById(tenantId: number, destinationId: number): Promise<Destination> {
    const destination = await this.destinationRepo.findOne({
      where: {
        id: destinationId,
        tenantId
      }
    })
    if (!destination) {
      throw new NotFoundException("Destination not found")
    }
    return destination
  }

}
