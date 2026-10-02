import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

@Entity('destinations')
@Index(['tenantId'])
export class Destination {
  @PrimaryGeneratedColumn()
  id: number;

  /* Multi-tenancy */

  @Column()
  tenantId: number;

  /* Subscription */

  @Column({type: 'json'})
  eventTypes: string[];

  /* display */
  @Column({ nullable: true })
  name: string;

  /* Target */

  @Column()
  url: string;

  @Column() //generated automatically if not provided
  secret: string;

  @Column({ type: 'json', nullable: true })
  headers?: Record<string, string>;

  /* Retry policy */

  @Column({ default: 3 })
  maxRetries: number;

  @Column({ default: 60 })
  retryDelaySeconds: number;

  /* Control */

  @Column({ default: true })
  isActive: boolean;

  @Column({type: 'timestamp', nullable: true })
  pausedAt?: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
