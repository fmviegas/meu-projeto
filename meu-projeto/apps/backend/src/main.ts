import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { parseCorsOrigins } from './common/cors-origins.js';
import { PrismaService } from './prisma/prisma.service.js';

async function bootstrap() {
    const app = await NestFactory.create(AppModule);
    const config = app.get(ConfigService);
    app.enableCors({ origin: parseCorsOrigins(config.get<string>('CORS_ORIGINS')) });
    // Fecha a conexão com o banco quando o servidor para.
    app.enableShutdownHooks();
    // Sem o banco, o servidor não sobe: melhor falhar aqui do que em cada requisição.
    await app.get(PrismaService).connect();
    await app.listen(process.env.PORT ?? 4000);
}

void bootstrap();
