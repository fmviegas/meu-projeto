import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { DomainErrorFilter } from './common/domain-error.filter.js';
import { ConfigModule } from '@nestjs/config';
import { ReportsModule } from './modules/reports/reports.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { PrismaModule } from './prisma/prisma.module.js';

@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
        }),
        ReportsModule,
        AuthModule,
        PrismaModule,
    ],
    controllers: [AppController],
    providers: [
        AppService,
        // Global e registrado aqui, não no main.ts, para valer também nos testes.
        { provide: APP_FILTER, useClass: DomainErrorFilter },
    ],
})
export class AppModule {}
