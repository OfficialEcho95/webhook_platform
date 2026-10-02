import { Controller, Get, Param, Req } from '@nestjs/common';
import { UserService } from './user.service';
import { ApiKeyOnly, type AuthenticatedRequest } from '../shared/decorators/apikey.decorator';

@Controller('users')
export class UserController {
  constructor(private readonly userService: UserService) { }
  
  @Get(':id')
  async getUser(@Param('id') id: number, @Req() request: AuthenticatedRequest) {
     console.log('USER:', request.user);
    return this.userService.findById(id);
  }
  
  
  @Get('me')
  async me(@Req() request: AuthenticatedRequest) {
    console.log('USER:', request.user);

    return {
      user: request.user,
    };
  }
}
