import { EmailRule, MaxLengthRule, RequiredRule, UnauthorizedError, Validator, type UseCase } from '@meu-projeto/shared';
import { User } from '../model';
import type { PasswordHasher, UserRepository } from '../provider';

export interface AuthenticateUserInput {
  readonly email: string;
  readonly password: string;
}

/** Sem a senha e sem o hash. */
export interface AuthenticateUserOutput {
  readonly id: string;
  readonly name: string;
  readonly email: string;
}

/** Confere o e-mail e a senha de quem quer entrar. Criar a sessão é do backend. */
export class AuthenticateUser implements UseCase<AuthenticateUserInput, AuthenticateUserOutput> {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
  ) {}

  /**
   * @throws ValidationException (422) se faltar um campo ou o e-mail for inválido.
   * @throws UnauthorizedError (401) com a mesma mensagem para e-mail inexistente e senha errada,
   * para não revelar quem tem conta.
   */
  async execute({ email, password }: AuthenticateUserInput): Promise<AuthenticateUserOutput> {
    const normalizedEmail = User.normalizeEmail(email);
    Validator.validate([
      { fieldCode: 'user.email', value: normalizedEmail, rules: [new RequiredRule(), new EmailRule()] },
      // Sem as regras de senha forte: uma senha criada antes de elas mudarem continua entrando.
      // O máximo é o do cadastro, e também recusa o que não for texto.
      { fieldCode: 'user.password', value: password, rules: [new RequiredRule(), new MaxLengthRule(128)] },
    ]);

    const user = await this.users.findByEmail(normalizedEmail);
    // Confere mesmo sem usuário: senão, a resposta mais rápida revelaria que o e-mail não existe.
    const valid = await this.hasher.verify(password, user?.passwordHash);
    if (!user || !valid) throw new UnauthorizedError('user.invalid.credentials');

    return { id: user.id, name: user.name, email: user.email };
  }
}
