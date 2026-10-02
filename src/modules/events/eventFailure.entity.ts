import {
  Column, CreateDateColumn,
  Entity, PrimaryGeneratedColumn
} from "typeorm";

export enum EventFailureStatus {
  PENDING = 'pending',
  RETRYING = 'retrying',
  FAILED = 'failed',
  REPLAYED = 'replayed',
  DEAD_LETTER = 'dead_letter',
}

@Entity('event_failures')
export class EventFailure {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  eventId: string;

  @Column()
  tenantId: number;

  @Column()
  eventType: string;

  @Column('json')
  payload: Record<string, any>;

  @Column()
  reason: string;

  @CreateDateColumn()
  failedAt: Date;
}