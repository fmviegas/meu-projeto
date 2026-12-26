import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { parseCorsOrigins } from './common/cors-origins.js';

async function bootstrap() {
    const app = await NestFactory.create(AppModule);
    const config = app.get(ConfigService);
    app.enableCors({ origin: parseCorsOrigins(config.get<string>('CORS_ORIGINS')) });
    await app.listen(process.env.PORT ?? 4000);
}

void bootstrap();
