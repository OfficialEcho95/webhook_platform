import { NestFactory } from '@nestjs/core';
import { SeedModule } from './seed.module';
import { SeedEngine } from './seed.engine';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(SeedModule);

  try {
    const engine = app.get(SeedEngine);
    await engine.run();
  } catch (error) {
    console.error('Error during seeding:', error);
  } 
  finally {
    await app.close();
  }
}

bootstrap();