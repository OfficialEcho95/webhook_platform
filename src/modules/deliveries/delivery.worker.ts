import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { createHmac } from 'crypto';

import { DeliveryService } from './delivery.service';
import { DeliveryStatus } from './delivery.entity';

@Injectable()
@Processor('delivery-queue')
export class DeliveryProcessor extends WorkerHost {
  private readonly logger = new Logger(DeliveryProcessor.name);

  constructor(
    private readonly deliveryService: DeliveryService,
  ) {
    super();
  }

  async process(job: Job): Promise<void> {
    this.logger.log(
      `🔥 DeliveryProcessor received job ${job.id}`,
    );

    this.logger.log(
      `Job data: ${JSON.stringify(job.data)}`,
    );

    const { deliveryId } = job.data;

    this.logger.log(
      `Processing delivery ${deliveryId}`,
    );

    const delivery =
      await this.deliveryService.getById(deliveryId);

    const event = delivery.event;
    const destination = delivery.destination;

    // Already completed
    if (
      delivery.status === DeliveryStatus.SUCCESS ||
      delivery.status === DeliveryStatus.DEAD_LETTER
    ) {
      this.logger.warn(
        `Skipping delivery ${delivery.id}; status=${delivery.status}`,
      );
      return;
    }

    await this.deliveryService.markInProgress(
      delivery.id,
    );

    const payload = {
      id: event.id,
      type: event.eventType,
      createdAt: event.createdAt,
      data: event.payload,
      actorId: event.actorId,
      metadata: event.metadata,
      tenantId: event.tenantId,
    };

    const body = JSON.stringify(payload);

    const timestamp = Date.now(); //so that we can verify the signature on the receiving end at this timestamp

    const signedPayload =
      `${timestamp}.${body}`;

    const signature = createHmac(
      'sha256',
      destination.secret,
    )
      .update(signedPayload)
      .digest('hex');

    const controller = new AbortController();

    const timeout = setTimeout(() => {
      controller.abort();
    }, 10_000);

    try {
      const response = await fetch(
        destination.url,
        {
          method: 'POST',
          signal: controller.signal,

          headers: {
            'Content-Type': 'application/json',

            'X-Webhook-Id':
              String(event.id),

            'X-Webhook-Event':
              event.eventType,

            'X-Webhook-Timestamp':
              String(timestamp),

            'X-Webhook-Signature':
              `t=${timestamp},v1=${signature}`,

            ...(destination.headers ?? {}),
          },

          body,
        },
      );

      const responseBody =
        await response.text();

      if (!response.ok) {
        throw new Error(
          `HTTP ${response.status} - ${responseBody}`,
        );
      }

      await this.deliveryService.markSuccess({
        deliveryId: delivery.id,
        responseStatus: response.status,
        responseBody,
      });

      this.logger.log(
        `Delivery ${delivery.id} succeeded`,
      );

    } catch (error: any) {

      const attemptsMade =
        job.attemptsMade + 1;

      const maxAttempts =
        Number(job.opts.attempts ?? 1);

      await this.deliveryService.markFailure({
        deliveryId: delivery.id,
        errorMessage:
          error?.message ?? 'Unknown delivery error',
        attemptNumber: attemptsMade,
        maxAttempts,
      });

      // this.logger.error(
      //   `Delivery ${delivery.id} failed ` +
      //   `(attempt ${attemptsMade}/${maxAttempts}): ` +
      //   `${error?.message}`,
      // );

      this.logger.error(
        `Delivery ${delivery.id} failed: ${error?.message}`,
      );

      this.logger.error(
        `Error name: ${error?.name}`,
      );

      this.logger.error(
        `Error cause: ${JSON.stringify(error?.cause)}`,
      );

      // BullMQ perform the retry.
      throw error;


    } finally {
      clearTimeout(timeout);
    }
  }
}