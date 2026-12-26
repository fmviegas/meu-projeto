import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser, Public, SignInService } from '@nestjs/authentication';
import {
  SkipThrottle,
  Throttle,
  ThrottlerGuard,
  minutes,
} from '@nestjs/throttler';
import { AuthenticateUser, RegisterUser } from '@meu-projeto/auth';
import type {
  AuthenticateUserInput,
  RegisterUserInput,
  RegisterUserOutput,
} from '@meu-projeto/auth';
import type { LoggedUser } from './session-auth.provider.js';

/**
 * Os erros dos casos de uso (401, 409 e 422) viram resposta no DomainErrorFilter.
 * Sem corpo, o `body` é undefined: o objeto vazio faz a validação acusar cada campo.
 */
@Controller('auth')
export class AuthController {
  constructor(
    private readonly registerUser: RegisterUser,
    private readonly authenticateUser: AuthenticateUser,
    private readonly signInService: SignInService,
  ) {}

  @Public()
  @Get()
  getInfo(): { message: string } {
    return { message: 'auth module is working' };
  }

  @Public()
  @Post('register')
  @UseGuards(ThrottlerGuard)
  @SkipThrottle({ account: true })
  register(@Body() body?: RegisterUserInput): Promise<RegisterUserOutput> {
    return this.registerUser.execute(body ?? ({} as RegisterUserInput));
  }

  /** Confere a senha, cria a sessão e envia o cookie. */
  @Public()
  @Post('login')
  @HttpCode(200)
  @UseGuards(ThrottlerGuard)
  @Throttle({
    default: { ttl: minutes(15), limit: 30 },
    account: { ttl: minutes(15), limit: 5 },
  })
  async login(@Body() body?: AuthenticateUserInput): Promise<LoggedUser> {
    const user = await this.authenticateUser.execute(
      body ?? ({} as AuthenticateUserInput),
    );
    await this.signInService.signIn(user.id, { method: 'password' });
    return user;
  }

  /** Pública para que sair funcione mesmo com a sessão já vencida. */
  @Public()
  @Post('logout')
  @HttpCode(204)
  async logout(): Promise<void> {
    await this.signInService.signOut();
  }

  @Get('me')
  me(@CurrentUser() user: LoggedUser): LoggedUser {
    return user;
  }
}
