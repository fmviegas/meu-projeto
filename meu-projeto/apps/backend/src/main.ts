import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { configureHttp } from './common/configure-http.js';
import { PrismaService } from './prisma/prisma.service.js';

async function bootstrap() {
    const app = await NestFactory.create(AppModule);
    configureHttp(app);
    // Fecha a conexão com o banco quando o servidor para.
    app.enableShutdownHooks();
    // Sem o banco, o servidor não sobe: melhor falhar aqui do que em cada requisição.
    await app.get(PrismaService).connect();
    await app.listen(process.env.PORT ?? 4000);
}

void bootstrap();
