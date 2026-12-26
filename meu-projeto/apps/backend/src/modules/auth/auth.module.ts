import { Module } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { AuthController } from './auth.controller.js';

@Module({
  controllers: [AuthController],
  providers: [
    // Cumpre a interface PasswordHasher do @meu-projeto/auth, com scrypt no custo padrão.
    // Quando o login chegar, o AuthenticationModule passa a fornecê-lo, e este provider sai.
    { provide: PasswordHasher, useFactory: () => new PasswordHasher() },
  ],
})
export class AuthModule {}
