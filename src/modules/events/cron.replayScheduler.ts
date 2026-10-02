import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Injectable()
export class ReplaySchedulerService implements OnModuleInit {
  constructor(
    @InjectQueue('event-replay')
    private readonly replayQueue: Queue,
  ) { }
  
 /**
  * this is passed on to the queue in replay.worker.ts
  * the reason we have a separate worker for scheduling is to keep 
  * the replay logic and the scheduling logic separate, and 
  * to ensure that the scheduling logic is not affected 
  * by any issues in the replay logic
  */
  async onModuleInit() {
    /**
     * Ensure repeatable job exists only once
     */
    await this.replayQueue.add(
      'replay-sweep',
      {},
      {
        repeat: {
          every: 2 * 60 * 1000, // every 2 minutes
        },
        removeOnComplete: true,
      },
    );
  }
}