import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { RegisterUser } from '@meu-projeto/auth';
import type { RegisterUserInput, RegisterUserOutput } from '@meu-projeto/auth';

@Controller('auth')
export class AuthController {
  constructor(private readonly registerUser: RegisterUser) {}

  @Get()
  getInfo(): { message: string } {
    return { message: 'auth module is working' };
  }

  /** Os erros do caso de uso (422 e 409) viram resposta no DomainErrorFilter. */
  @Post('register')
  @UseGuards(ThrottlerGuard)
  register(@Body() body?: RegisterUserInput): Promise<RegisterUserOutput> {
    // Sem corpo, o body é undefined: o objeto vazio faz a validação acusar cada campo.
    return this.registerUser.execute(body ?? ({} as RegisterUserInput));
  }
}
