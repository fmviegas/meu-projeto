import { Module } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { ThrottlerModule, minutes } from '@nestjs/throttler';
import { RegisterUser } from '@meu-projeto/auth';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { AuthController } from './auth.controller.js';
import { PrismaUserRepository } from './prisma-user.repository.js';

@Module({
  imports: [
    PrismaModule,
    // Vale nas rotas com ThrottlerGuard, por IP. Cada hash de senha usa uns 128 MB:
    // sem limite, muitos cadastros seguidos sobrecarregariam o servidor.
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: minutes(1), limit: 10 }],
      errorMessage: 'too.many.requests',
    }),
  ],
  controllers: [AuthController],
  providers: [
    PrismaUserRepository,
    // Cumpre a interface PasswordHasher do @meu-projeto/auth, com scrypt no custo padrão.
    // Quando o login chegar, o AuthenticationModule passa a fornecê-lo, e este provider sai.
    { provide: PasswordHasher, useFactory: () => new PasswordHasher() },
    {
      provide: RegisterUser,
      useFactory: (users: PrismaUserRepository, hasher: PasswordHasher) =>
        new RegisterUser(users, hasher),
      inject: [PrismaUserRepository, PasswordHasher],
    },
  ],
})
export class AuthModule {}
