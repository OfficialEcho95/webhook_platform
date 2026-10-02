import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { TenantEntity } from '../tenants/tenant.entity';

export enum ApiKeyType {
  TEST = 'test',
  LIVE = 'live',
}

@Entity('api_keys')
export class ApiKey {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  tenantId: number;

  @ManyToOne(() => TenantEntity, (tenant) => tenant.apiKeys, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'tenantId' })
  tenantEntity!: TenantEntity;

  @Column({ unique: true })
  key: string;

  @Column({ type: 'enum', enum: ApiKeyType, default: ApiKeyType.TEST })
  type: ApiKeyType;

  @Column({ default: true })
  active: boolean;

  @Column({ nullable: true })
  description?: string;

  @CreateDateColumn()
  createdAt: Date;

  @Column({type: 'datetime', nullable: true })
  revokedAt: Date | null;
}