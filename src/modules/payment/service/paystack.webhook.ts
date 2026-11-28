import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, DataSource } from "typeorm";
import { PaymentEntity } from "../entity/payment.entity";
import { TenantService } from "../../tenants/tenant.service";
import { ApiKeyService } from "src/modules/api-keys/api-key.service";

@Injectable()
export class PaystackWebhookHandler {
  private readonly logger = new Logger(PaystackWebhookHandler.name);

  constructor(
    
    private readonly tenantService: TenantService,
    private readonly dataSource: DataSource,
  ) {}

  async handleWebhook(event: any) {
    if (event.event !== "charge.success") {
      return { received: true };
    }

    const { reference } = event.data;

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // 1. Fetch with a pessimistic lock to block duplicate concurrent webhooks
      const payment = await queryRunner.manager.findOne(PaymentEntity, {
        where: { reference },
        lock: { mode: "pessimistic_write" },
      });

      // 2. Idempotency Check: Exit cleanly if payment missing or already processed
      if (!payment || payment.verified) {
        await queryRunner.rollbackTransaction();
        return { received: true };
      }

      // 3. Update payment status within the transaction
      payment.verified = true;
      await queryRunner.manager.save(payment);

      // 4. Upgrade tenant plan within the SAME database transaction
      await this.tenantService.upgradeTenantPlan(
        queryRunner.manager,
        payment.tenantId,
        payment.plan,
      );

      // 5. Commit all changes atomically
      await queryRunner.commitTransaction();

      this.logger.log(
        `Payment verified & tenant ${payment.tenantId} upgraded to plan ${payment.plan}.`,
      );
    } catch (error) {
      // Rollback guarantees payment.verified stays false if the upgrade crashes
      await queryRunner.rollbackTransaction();
      this.logger.error(`Webhook processing failed for ref ${reference}: ${error}`);
      
      // Throw error so NestJS returns HTTP 500, triggering Paystack to retry later
      throw error;
    } finally {
      await queryRunner.release();
    }

    return { received: true };
  }
}