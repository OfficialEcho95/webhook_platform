import { Injectable, Logger } from '@nestjs/common';
import { faker } from '@faker-js/faker';
import { DataSource, EntityManager } from 'typeorm';
import { TenantService } from 'src/modules/tenants/tenant.service';
import {TenantEntity,TenantPlan} from 'src/modules/tenants/tenant.entity';
import { UserEntity } from 'src/modules/users/user.entity';

@Injectable()
export class TenantsSeeder {
  private readonly logger = new Logger(TenantsSeeder.name);

  constructor(
    private readonly tenantService: TenantService,
    private readonly dataSource: DataSource,
  ) {}

  async seed(users: UserEntity[]): Promise<TenantEntity[]> {
    this.logger.log('Creating tenants...');

    const OWNER_COUNT = Math.floor(users.length * 0.25);

    const owners = users.slice(0, OWNER_COUNT);
    const availableMembers = [...users.slice(OWNER_COUNT)];

    const tenants: TenantEntity[] = [];

    for (let i = 0; i < owners.length; i++) {
      const owner = owners[i];

      const company = faker.company.name();

      const tenant = await this.tenantService.createTenant(
        {
          name: company,
          slug: faker.helpers.slugify(company).toLowerCase(),
        },
        owner.id,
      );

      /**
       * Determine desired plan
       */
      let plan = TenantPlan.FREE;

      if (i % 5 === 0) {
        plan = TenantPlan.ENTERPRISE;
      } else if (i % 2 === 0) {
        plan = TenantPlan.PRO;
      }

      /**
       * Upgrade using the production service
       */
      if (plan !== TenantPlan.FREE) {
        const result = await this.tenantService.upgradeTenantPlan(
          this.dataSource.manager as EntityManager,
          tenant.id,
          plan,
        );

        tenant.plan = result.updatedPlan.plan;
        tenant.subscriptionDate = result.updatedPlan.subscriptionDate;
        tenant.subscriptionExpiry = result.updatedPlan.subscriptionExpiry;
      }

      /**
       * FREE tenants cannot have members.
       */
      if (tenant.plan === TenantPlan.FREE) {
        tenants.push(tenant); 
        continue;
      }

      /**
       * Add members based on plan
       */
      const membersToAdd =
        tenant.plan === TenantPlan.PRO
          ? faker.number.int({ min: 2, max: 6 })
          : faker.number.int({ min: 8, max: 15 });

      for (
        let j = 0;
        j < membersToAdd && availableMembers.length > 0;
        j++
      ) {
        const member = availableMembers.shift();

        if (!member) {
          break;
        }

        try {
          await this.tenantService.addUserToTenant(
            tenant.id,
            member.id,
          );
        } catch (err) {
          this.logger.warn(
            `Failed to add user ${member.id} to tenant ${tenant.id}`,
          );
        }
      }

      tenants.push(tenant);
    }

    this.logger.log(`Created ${tenants.length} tenants.`);

    return tenants;
  }
}