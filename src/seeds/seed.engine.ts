import { Injectable, Logger } from '@nestjs/common';
import { UsersSeeder } from './users.seed';
import { SEED } from './constants';
import { DataSource } from 'typeorm';
import { TenantsSeeder } from './tenants.seed';
import { DestinationsSeeder } from './destinations.seed';
import { EventsSeeder } from './events.seed';

@Injectable()
export class SeedEngine {
    private readonly logger = new Logger(SeedEngine.name);

    constructor(
        private readonly dataSource: DataSource,
        private readonly usersSeeder: UsersSeeder,
        private readonly tenantsSeeder: TenantsSeeder,
        private readonly destinationsSeeder: DestinationsSeeder,
        private readonly eventsSeeder: EventsSeeder,
    ) { }


    async clearDatabase(): Promise<void> {
        this.logger.log('Clearing database...');

        // set foreign key checks to 0 to allow truncating tables with foreign key constraints
        await this.dataSource.query('SET FOREIGN_KEY_CHECKS = 0;');

        try {
            const tables = [
                'api_keys',
                'deliveries',
                'destinations',
                'event_failures',
                'events',
                'payments',
                'tenant_invitations',
                'tenant_users',
                'tenants_users_users',
                'tenants',
                'users',
            ];

            for (const table of tables) {
                await this.dataSource.query(`TRUNCATE TABLE ${table};`);
            }
        } finally {
            await this.dataSource.query('SET FOREIGN_KEY_CHECKS = 1;');
        }
        this.logger.log('Database cleared.');
    }


    async run(): Promise<void> {
        await this.clearDatabase();

        this.logger.log('Starting database seeding...');

        const users = await this.usersSeeder.seed(SEED.users);
        const tenants = await this.tenantsSeeder.seed(users);
        const destinations = await this.destinationsSeeder.seed(tenants);
        const events = await this.eventsSeeder.seed(tenants, users, destinations);

        this.logger.log(
            `Seed completed:
     Users: ${users.length}
     Tenants: ${tenants.length}
     Destinations: ${destinations.length}
     Events: ${events.length}`,
        );


    }
}