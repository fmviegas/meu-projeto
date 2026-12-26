import { User } from '@meu-projeto/auth';
import {
  minutes,
  normalizeIp,
  type ThrottlerModuleOptions,
} from '@nestjs/throttler';

/** O e-mail do corpo da requisição, ou `''`. O limite roda antes da validação: pode vir qualquer coisa. */
function accountEmail(req: Record<string, unknown>): string {
  const email = (req.body as { email?: unknown } | undefined)?.email;
  return typeof email === 'string' ? User.normalizeEmail(email) : '';
}

/**
 * Limites das rotas com ThrottlerGuard. Cada hash de senha usa uns 128 MB: sem limite, muitas
 * tentativas seguidas sobrecarregariam o servidor, além de permitir adivinhar senhas.
 */
export const throttlerOptions: ThrottlerModuleOptions = {
  throttlers: [
    { name: 'default', ttl: minutes(1), limit: 10 },
    // Por e-mail e IP: várias pessoas no mesmo IP não gastam o limite umas das outras.
    {
      name: 'account',
      ttl: minutes(15),
      limit: 5,
      skipIf: (context) =>
        accountEmail(context.switchToHttp().getRequest()) === '',
      getTracker: (req) =>
        `${accountEmail(req)}|${normalizeIp(req.ip as string)}`,
    },
  ],
  errorMessage: 'too.many.requests',
};
