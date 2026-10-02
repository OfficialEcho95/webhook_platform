import { Controller, Post, Body } from "@nestjs/common";
import { DeliveryService } from "./delivery.service";
import { ApiKeyOnly } from "../shared/decorators/apikey.decorator";

@Controller('delivery')
export class DeliveryController {
    constructor(private readonly deliveryService: DeliveryService) { }
    
    @ApiKeyOnly()
    @Post()
    create(@Body() body: {eventId: any, destinationId: any}) {
        return this.deliveryService.create(body.eventId, body.destinationId)
    }
}