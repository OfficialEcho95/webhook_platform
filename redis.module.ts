import { RedisServer } from './redisServer';
import { Global, Module } from '@nestjs/common';

@Global()
@Module({
  providers: [RedisServer],
  exports: [RedisServer],
})
export class RedisModule {}