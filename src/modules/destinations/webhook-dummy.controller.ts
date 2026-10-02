import { Body, Controller, Headers, Post } from "@nestjs/common";
import { Public } from "../shared/decorators/public.decorators";

@Controller('webhook-test')
export class WebhookTestController {

    @Public()
    @Post()
    receive(@Headers() headers: Record<string, string>, @Body() body: any) {
        console.log('========== WEBHOOK RECEIVED ==========');

        console.log('Headers:', headers);
        console.log('Body:', body);

        return {
            received: true,
        };
    }
}