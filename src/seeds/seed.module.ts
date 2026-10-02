import { Module } from "@nestjs/common";
import { AppModule } from '../main/app.module';
import { SeedEngine } from "./seed.engine";
import { UsersSeeder } from "./users.seed";
import { AuthService } from "src/modules/auth/auth.service";
import { UserModule } from "src/modules/users/user.module";
import { UserEntity } from "src/modules/users/user.entity";
import { TypeOrmModule } from "@nestjs/typeorm";
import { AuthModule } from "src/modules/auth/auth.module";
import { JwtModule } from "@nestjs/jwt";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { TenantEntity } from "src/modules/tenants/tenant.entity";
import { TenantModule } from "src/modules/tenants/tenant.module";
import { TenantsSeeder } from "./tenants.seed";
import { DestinationsSeeder } from "./destinations.seed";
import { DestinationModule } from "src/modules/destinations/destination.module";
import { Destination } from "src/modules/destinations/destination.entity";
import { EventEntity } from "src/modules/events/event.entity";
import { EventModule } from "src/modules/events/event.module";
import { EventsSeeder } from "./events.seed";
@Module({
    imports: [AppModule, TypeOrmModule.forFeature([UserEntity]),
        JwtModule.registerAsync({
            imports: [ConfigModule],
            inject: [ConfigService],
            useFactory: (config: ConfigService) => ({
                secret: config.get<string>('JWT_SECRET'),
                signOptions: { expiresIn: '6h' },
            }),
        }),
        AuthModule,
        UserModule,
        DestinationModule,
        TenantModule,
        EventModule,
        TypeOrmModule.forFeature([TenantEntity]),
        TypeOrmModule.forFeature([Destination]),
        TypeOrmModule.forFeature([EventEntity]),
    ],
    providers: [SeedEngine, UsersSeeder, TenantsSeeder, DestinationsSeeder, EventsSeeder],
})
export class SeedModule { }