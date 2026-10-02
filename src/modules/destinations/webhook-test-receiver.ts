import { Controller, Post, Req, Headers, RawBody } from "@nestjs/common";
import { WebhookVerifierService } from "./webhook-verifier.service";
import type { RawBodyRequest } from '@nestjs/common';

@Controller('test-webhook')
export class TestWebhookController {
  constructor(
    private readonly webhookVerifier: WebhookVerifierService,
  ) {}

  @Post('test-webhook')
  receiveWebhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('x-webhook-signature') signature: string,
  ) {
    console.log('\n========== WEBHOOK RECEIVED ==========');
    console.log('Signature:', signature);

    if (!signature) {
      throw new Error('Missing webhook signature');
    }

    if (!req.rawBody) {
      throw new Error('Missing raw body');
    }

    const secret = process.env.WEBHOOK_SECRET;

    if (!secret) {
      throw new Error('Missing webhook secret');
    }

    this.webhookVerifier.verify(
      req.rawBody,
      signature,
      secret,
    );

    console.log('✅ WEBHOOK SIGNATURE VALID');
    console.log('Raw body:', req.rawBody.toString('utf8'));
    console.log('Parsed body:', req.body);

    return { received: true };
  }
}