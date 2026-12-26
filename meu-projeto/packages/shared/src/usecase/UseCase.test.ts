import { beforeEach, describe, expect, it } from '@jest/globals';
import {
  EmailRule,
  Entity,
  MinLengthRule,
  RequiredRule,
  StrongPasswordRule,
  ValidationError,
  ValidationException,
  Validator,
  type EntityProps,
  type UseCase,
} from '../index';

// ---------------------------------------------------------------------------
// Exemplo de caso de uso concreto: cadastrar um usuário.
// Numa aplicação, cada parte abaixo ficaria no seu arquivo, dentro do módulo (ex.: modules/user).
// ---------------------------------------------------------------------------

/** Entidade: guarda o hash da senha, nunca a senha. */
interface UserProps extends EntityProps {
  readonly name: string;
  readonly email: string;
  readonly passwordHash: string;
}

class User extends Entity<UserProps> {
  constructor(props: UserProps) {
    super(props);
  }

  get name(): string {
    return this.props.name;
  }

  get email(): string {
    return this.props.email;
  }

  get passwordHash(): string {
    return this.props.passwordHash;
  }

  protected validate(): void {
    Validator.validate([
      { fieldCode: 'user.name', value: this.props.name, rules: [new RequiredRule(), new MinLengthRule(3)] },
      { fieldCode: 'user.email', value: this.props.email, rules: [new RequiredRule(), new EmailRule()] },
      { fieldCode: 'user.passwordHash', value: this.props.passwordHash, rules: [new RequiredRule()] },
    ]);
  }
}

/** Portas: o caso de uso depende destas interfaces, não do banco ou da biblioteca de hash. */
interface UserRepository {
  findByEmail(email: string): Promise<User | null>;
  save(user: User): Promise<void>;
}

interface PasswordHasher {
  hash(password: string): Promise<string>;
}

/** Entrada e saída do caso de uso. A saída não expõe a senha nem o hash. */
interface RegisterUserInput {
  name: string;
  email: string;
  password: string;
}

interface RegisterUserOutput {
  id: string;
  name: string;
  email: string;
}

/** O caso de uso: um único método, execute(entrada) => Promise<saída>. */
class RegisterUser implements UseCase<RegisterUserInput, RegisterUserOutput> {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
  ) {}

  async execute(input: RegisterUserInput): Promise<RegisterUserOutput> {
    // A senha não fica na entidade (só o hash), então é validada aqui, antes do hash.
    Validator.validate([
      { fieldCode: 'user.password', value: input.password, rules: [new RequiredRule(), new StrongPasswordRule()] },
    ]);

    if (await this.users.findByEmail(input.email)) {
      throw new ValidationException([new ValidationError('user.email', 'already.in.use')]);
    }

    const user = new User({
      name: input.name,
      email: input.email,
      passwordHash: await this.hasher.hash(input.password),
    });
    await this.users.save(user);

    return { id: user.id, name: user.name, email: user.email };
  }
}

// ---------------------------------------------------------------------------
// Implementações de teste das portas. Na aplicação, seriam o banco e uma biblioteca como bcrypt.
// ---------------------------------------------------------------------------

class InMemoryUserRepository implements UserRepository {
  readonly saved: User[] = [];

  async findByEmail(email: string): Promise<User | null> {
    return this.saved.find(user => user.email === email) ?? null;
  }

  async save(user: User): Promise<void> {
    this.saved.push(user);
  }
}

class FakeHasher implements PasswordHasher {
  async hash(password: string): Promise<string> {
    return `hashed:${password}`;
  }
}

async function validationCodes(promise: Promise<unknown>): Promise<string[]> {
  try {
    await promise;
  } catch (exception) {
    if (exception instanceof ValidationException) return exception.errors.map(error => error.fullCode);
    throw exception;
  }
  throw new Error('nenhuma ValidationException foi lançada');
}

describe('UseCase: exemplo RegisterUser', () => {
  const input: RegisterUserInput = { name: 'Ana Silva', email: 'ana@example.com', password: 'Senha#123' };
  let users: InMemoryUserRepository;
  let registerUser: UseCase<RegisterUserInput, RegisterUserOutput>;

  beforeEach(() => {
    users = new InMemoryUserRepository();
    // Quem usa o caso de uso conhece só a interface UseCase<I, O>.
    registerUser = new RegisterUser(users, new FakeHasher());
  });

  it('cadastra o usuário e devolve a saída, sem a senha', async () => {
    const output = await registerUser.execute(input);

    expect(output).toEqual({ id: expect.any(String), name: 'Ana Silva', email: 'ana@example.com' });
    expect(output).not.toHaveProperty('password');
    expect(output).not.toHaveProperty('passwordHash');
  });

  it('salva a entidade com o hash da senha, e não a senha', async () => {
    const output = await registerUser.execute(input);

    expect(users.saved).toHaveLength(1);
    expect(users.saved[0].id).toBe(output.id);
    expect(users.saved[0].passwordHash).toBe('hashed:Senha#123');
  });

  it('rejeita uma senha fraca sem salvar nada', async () => {
    expect(await validationCodes(registerUser.execute({ ...input, password: 'fraca' }))).toEqual([
      'user.password.min.length',
    ]);
    expect(users.saved).toHaveLength(0);
  });

  it('rejeita dados inválidos da entidade sem salvar nada', async () => {
    expect(await validationCodes(registerUser.execute({ ...input, name: 'Al', email: 'ana' }))).toEqual([
      'user.name.min.length',
      'user.email.invalid.email',
    ]);
    expect(users.saved).toHaveLength(0);
  });

  it('rejeita um e-mail que já está em uso', async () => {
    await registerUser.execute(input);

    expect(await validationCodes(registerUser.execute({ ...input, name: 'Outra Ana' }))).toEqual([
      'user.email.already.in.use',
    ]);
    expect(users.saved).toHaveLength(1);
  });

  it('cada execução é independente e gera um id novo', async () => {
    const first = await registerUser.execute(input);
    const second = await registerUser.execute({ ...input, email: 'bia@example.com' });

    expect(first.id).not.toBe(second.id);
    expect(users.saved.map(user => user.email)).toEqual(['ana@example.com', 'bia@example.com']);
  });
});
