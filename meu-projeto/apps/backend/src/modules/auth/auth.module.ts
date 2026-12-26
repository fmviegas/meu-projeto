import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthenticationModule, PasswordHasher } from '@nestjs/authentication';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthenticateUser, RegisterUser } from '@meu-projeto/auth';
import { parseCorsOrigins } from '../../common/cors-origins.js';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { AuthController } from './auth.controller.js';
import { throttlerOptions } from './login-throttler.js';
import { PrismaSessionStore } from './prisma-session.store.js';
import { PrismaUserRepository } from './prisma-user.repository.js';
import { SessionAuth } from './session-auth.provider.js';

/**
 * Cadastro e login. O AuthenticationModule liga um guard global: toda rota do backend exige
 * login, a não ser que tenha `@Public()`.
 */
@Module({
  imports: [
    PrismaModule,
    ThrottlerModule.forRoot(throttlerOptions),
    AuthenticationModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        session: {
          // Termina após 1 dia sem uso, ou 7 dias depois do login.
          idleTtl: '1d',
          absoluteTtl: '7d',
          trustedOrigins: parseCorsOrigins(config.get<string>('CORS_ORIGINS')),
        },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    PrismaUserRepository,
    PrismaSessionStore,
    SessionAuth,
    // O PasswordHasher (scrypt, no custo padrão) vem do AuthenticationModule.
    ...[RegisterUser, AuthenticateUser].map((useCase) => ({
      provide: useCase,
      useFactory: (users: PrismaUserRepository, hasher: PasswordHasher) =>
        new useCase(users, hasher),
      inject: [PrismaUserRepository, PasswordHasher],
    })),
  ],
})
export class AuthModule {}
