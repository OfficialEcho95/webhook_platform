import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RedisModule } from '../../redis.module';
import { APP_GUARD } from '@nestjs/core';
import { AuthGuard } from '../modules/shared/guards/auth.guard';
import { RolesGuard } from '../modules/shared/guards/roles.guard';
import { TenantGuard } from '../modules/shared/guards/tenant.guard';
import { AuthModule } from '../modules/auth/auth.module';
import { TenantModule } from 'src/modules/tenants/tenant.module';
import { UserModule } from 'src/modules/users/user.module';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ScheduleModule } from "@nestjs/schedule";
import { BullModule } from '@nestjs/bullmq';
import { ApiKeyGuard } from 'src/modules/shared/guards/api-keys.guard';
import { ApiKeyModule } from 'src/modules/api-keys/api-key.module';
import { DeliveryModule } from 'src/modules/deliveries/delivery.module';
import { RateLimitInterceptor }  from 'src/modules/shared/guards/rateInterceptor';
import { DestinationModule } from 'src/modules/destinations/destination.module';
import { EventModule } from 'src/modules/events/event.module';


@Module({
  imports: [
    BullModule.forRoot({
      connection: {
        host: process.env.REDIS_HOST || 'localhost',
        port: process.env.REDIS_PORT ? Number(process.env.REDIS_PORT) : 6379,
      }
    }),
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    EventEmitterModule.forRoot({
      wildcard: true, // Allow wildcard events like 'tenant.*'
      delimiter: '.',
    }), // Initializes the event system/bus
    RedisModule,
    EventModule,
    DestinationModule,
    ApiKeyModule,
    DeliveryModule, AuthModule, TenantModule, UserModule,
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule,],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'mysql',
        host: config.get<string>('DB_HOST'),
        port: config.get<number>('DB_PORT'),
        username: config.get<string>('DB_USERNAME'),
        password: config.get<string>('DB_PASSWORD'),
        database: config.get<string>('DB_NAME'),
        autoLoadEntities: true,
        synchronize: false,
        logging: false,
      })

    }),
    ScheduleModule.forRoot(),
  ],
  controllers: [AppController],
  providers: [AppService,
    { provide: APP_GUARD, useClass: AuthGuard },
    { provide: APP_GUARD, useClass: ApiKeyGuard },
    { provide: APP_GUARD, useClass: TenantGuard },
    { provide: APP_GUARD, useClass: RateLimitInterceptor },
  ],
})
export class AppModule { }
