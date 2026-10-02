import { Injectable, UnauthorizedException } from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'crypto';

@Injectable()
export class WebhookVerifierService {
    private readonly toleranceSeconds = 5 * 60 * 1000; // 5 minutes

    verify(
        rawBody: string | Buffer,
        signatureHeader: string,
        secret: string
    ): boolean {
        if (!signatureHeader) {
            throw new UnauthorizedException('Missing signature header');
        }
        const { timestamp, signature } = this.parseSignatureHeader(signatureHeader);
        this.verifyTimestamp(timestamp);

        const body = typeof rawBody === 'string' ? rawBody : rawBody.toString('utf8');
        const signedPayload = `${timestamp}.${body}`;
        const expectedSignature = createHmac('sha256', secret).update(signedPayload).digest('hex');

        const received = Buffer.from(signature, 'utf8');
        const expected = Buffer.from(expectedSignature, 'utf8');

        if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
            throw new UnauthorizedException('Invalid webhook signature');
        }

        return true;
    }
    private parseSignatureHeader(header: string): { timestamp: number; signature: string } {
        const parts = header.split(',');
        const timestampPart = parts.find(part => part.startsWith('t='));
        const signaturePart = parts.find(part => part.startsWith('v1='));

        if (!timestampPart || !signaturePart) {
            throw new UnauthorizedException('Malformed webhook signature');
        }

        const timestamp = parseInt(timestampPart.substring(2));
        const signature = signaturePart.substring(3);

        if (!Number.isFinite(timestamp) || !signature) {
            throw new UnauthorizedException('Malformed webhook signature');
        }

        return { timestamp, signature };
    }
    private verifyTimestamp(timestamp: number): void { 
        const now = Date.now();
        const age  = Math.abs(now-timestamp);
        const toleranceMs = this.toleranceSeconds*1000 ; // Convert seconds to milliseconds
        if (age > toleranceMs) {
            throw new UnauthorizedException('Webhook signature has expired');
        }
    }
}