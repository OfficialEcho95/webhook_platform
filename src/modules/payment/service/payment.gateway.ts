import { Injectable, BadRequestException, InternalServerErrorException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { HttpService } from "@nestjs/axios";
import { firstValueFrom } from "rxjs";
import { InjectRepository } from "@nestjs/typeorm";
import { DataSource, MoreThan } from "typeorm";
import { Repository } from "typeorm";
import { PaymentEntity } from "../entity/payment.entity";
import { TenantPlan } from "../../tenants/tenant.entity";
import { v4 as uuidv4 } from "uuid";
import { TenantService } from "../../tenants/tenant.service";

@Injectable()
export class PaystackService {
    private readonly baseUrl = "https://api.paystack.co";

    constructor(
        private readonly httpService: HttpService,
        private readonly configService: ConfigService,
        @InjectRepository(PaymentEntity)
        private readonly paymentRepository: Repository<PaymentEntity>,
    ) { }

    /** PLAN PRICING (kobo handled later) */
    private readonly planPricing: Record<TenantPlan, number> = {
        free: 0,
        pro: 5000,
        enterprise: 15000,
    };

    async initializeTenantUpgrade(
        tenantId: number,
        plan: TenantPlan,
        userId: number,
        email: string,
    ) {
        if (!this.planPricing[plan] || plan === TenantPlan.FREE) {
            throw new BadRequestException("Invalid upgrade plan");
        }

        const amount = this.planPricing[plan];
        // idempotency
        const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000);
        const existingPendingPayment = await this.paymentRepository.findOne({
            where: {
                tenantId,
                plan,
                verified: false,
                createdAt: MoreThan(fifteenMinutesAgo),
            },
            order: { createdAt: "DESC" }
        });

        if (existingPendingPayment) {
            return {
                status: true,
                message: "Reused active checkout session",
                data: {
                    // authorization_url: existingPendingPayment.authorizationUrl,
                    reference: existingPendingPayment.reference,
                },
            };
        }

        const reference = uuidv4();

        const payment = this.paymentRepository.create({
            tenantId,
            currency: "NGN",
            plan,
            amount,
            reference,
            verified: false,
            userId, // initiator of upgrade
        });

        const paystackResponse = await this.initializePayment({
            amount,
            email,
            reference,
            metadata: {
                tenantId,
                plan,
                userId, // initiator of upgrade
                paymentId: payment.id, // local payment record id
            }
        });

        await this.paymentRepository.save(payment);


        return paystackResponse;
    };


    private async initializePayment(payload: {
    amount: number;
    email: string;
    reference: string;
    metadata: Record<string, any>;
}) {
    try {
        const response = await firstValueFrom(
            this.httpService.post(
                `${this.baseUrl}/transaction/initialize`,
                {
                    amount: payload.amount * 100, // kobo
                    email: payload.email,
                    reference: payload.reference,
                    metadata: payload.metadata,
                },
                {
                    headers: {
                        Authorization: `Bearer ${this.configService.get<string>(
                            "PAYSTACK_SECRET_KEY",
                        )}`,
                        "Content-Type": "application/json",
                    },
                },
            ),
        );
        return response.data;
    } catch (error) {
        throw new InternalServerErrorException(error || 'Failed to initialize payment');
    }
}

    async verifyPayment(reference: string) {
    let response: any;
    try {
         response = await firstValueFrom(
            this.httpService.get(
                `${this.baseUrl}/transaction/verify/${encodeURIComponent(reference)}`,
                {
                    headers: {
                        Authorization: `Bearer ${this.configService.get<string>(
                            "PAYSTACK_SECRET_KEY",
                        )}`,
                    },
                },
            ),
        );
        return response.data;

    } catch (error) {
        throw new BadRequestException(error || 'Payment verification failed');
    }
//     if (!paystackResponse.status || paystackResponse.data.status !== "success") {
//         throw new BadRequestException("Payment not successful");
//     }

//     const QueryRunner = this.dataSource.createQueryRunner();
//     await QueryRunner.connect();
//     await QueryRunner.startTransaction();

//     try {
//         const payment = await QueryRunner.manager.findOne(PaymentEntity, {
//             where: { reference },
//             lock: { mode: "pessimistic_write" },
//         })

//         if (!payment) {
//             throw new BadRequestException("Payment reference not found");
//         }
//         if (payment.verified) {
//             await QueryRunner.rollbackTransaction();
//             return {
//                 status: true,
//                 message: "Payment already verified",
//                 data: paystackResponse.data,
//             };
//         }
//         payment.verified = true;
//         await QueryRunner.manager.save(payment);

//         //upgrade tenant plan
//         await this.tenantService.upgradeTenantPlan(
//             QueryRunner.manager, 
//             payment.tenantId,
//             payment.plan
//         );
//         await QueryRunner.commitTransaction();

//         return {
//             status: true,
//             message: "Payment verified and tenant upgraded successfully",
//             data: paystackResponse.data,
//         };
//     } catch (error) {
//         await QueryRunner.rollbackTransaction();
//         throw error;
//     } finally {
//         await QueryRunner.release();
//     }
// } 
    }
}