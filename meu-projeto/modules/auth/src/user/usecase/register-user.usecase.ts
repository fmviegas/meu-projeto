import { ConflictError, RequiredRule, StrongPasswordRule, Validator, type UseCase } from '@meu-projeto/shared';
import { User } from '../model';
import type { PasswordHasher, UserRepository } from '../provider';

export interface RegisterUserInput {
  readonly name: string;
  readonly email: string;
  readonly password: string;
}

/** Sem a senha e sem o hash. */
export interface RegisterUserOutput {
  readonly id: string;
  readonly name: string;
  readonly email: string;
}

export class RegisterUser implements UseCase<RegisterUserInput, RegisterUserOutput> {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
  ) {}

  /**
   * @throws ValidationException (422) com todas as falhas de nome, e-mail e senha.
   * @throws ConflictError (409) se o e-mail já estiver em uso.
   */
  async execute({ name, email, password }: RegisterUserInput): Promise<RegisterUserOutput> {
    // 1. Tudo de uma vez, antes do hash, que é lento de propósito.
    Validator.validate([
      ...User.profileFields({ name, email }),
      // A StrongPasswordRule aprova o vazio: sem a RequiredRule, uma senha vazia passaria.
      { fieldCode: 'user.password', value: password, rules: [new RequiredRule(), new StrongPasswordRule()] },
    ]);

    // 2. Evita o hash à toa e dá um erro claro. A garantia é do índice único, no create().
    if (await this.users.findByEmail(User.normalizeEmail(email))) {
      throw new ConflictError('user.email.already.in.use');
    }

    // 3. Só o hash entra na entidade.
    const passwordHash = await this.hasher.hash(password);

    // 4. O construtor chama validate().
    const user = new User({ name, email, passwordHash });

    // 5. Persiste pela interface.
    await this.users.create(user);

    return { id: user.id, name: user.name, email: user.email };
  }
}
