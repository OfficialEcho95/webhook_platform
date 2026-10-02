import { Repository } from "typeorm";
import { EventFailure } from "./eventFailure.entity";
import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";

@Injectable()
export class EventFailureService {
  constructor(
    @InjectRepository(EventFailure)
    private readonly failureRepo: Repository<EventFailure>,
  ) { }

  async recordFailure(input: {
    eventId: string;
    tenantId: number;
    eventType: string;
    payload: Record<string, any>;
    reason: string;
  }): Promise<EventFailure> {
    return this.failureRepo.save(
      this.failureRepo.create(input),
    );
  }
}