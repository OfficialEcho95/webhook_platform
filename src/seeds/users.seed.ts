/**
 * flow is seedEngine -> userSeeder -> AuthService.createSeedUser
 */

import { Injectable, Logger } from "@nestjs/common";
import { AuthService } from "../modules/auth/auth.service";
import { faker } from "@faker-js/faker";

@Injectable()
export class UsersSeeder {
    private readonly logger = new Logger(UsersSeeder.name);

    constructor(private readonly authService: AuthService) { }

    async seed(count: number): Promise<any[]> {
        this.logger.log(`Creating ${count} seed users...`);

        const users: any[] = [];

        for (let i = 0; i < count; i++) {
            const user = await this.authService.createSeedUser({
                firstname: faker.person.firstName(),
                lastname: faker.person.lastName(),
                email: faker.internet.email(),
                password: "Password123!",
                phone: faker.phone.number(),
            });

            users.push(user);
        }
        this.logger.log(`Created ${users.length} seed users.`);
        return users;
    }
}