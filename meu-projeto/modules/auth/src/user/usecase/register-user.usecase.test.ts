import { beforeEach, describe, expect, it } from '@jest/globals';
import { ConflictError, ValidationException } from '@meu-projeto/shared';
import { RegisterUser, type PasswordHasher, type RegisterUserInput, type User, type UserRepository } from '../index';

class InMemoryUserRepository implements UserRepository {
  readonly saved: User[] = [];

  async findByEmail(email: string): Promise<User | null> {
    return this.saved.find(user => user.email === email) ?? null;
  }

  async findById(id: string): Promise<User | null> {
    return this.saved.find(user => user.id === id) ?? null;
  }

  async create(user: User): Promise<void> {
    // Sem await entre conferir e salvar: atômico, como o índice único do banco.
    if (this.saved.some(other => other.email === user.email)) throw new ConflictError('user.email.already.in.use');
    this.saved.push(user);
  }
}

class FakeHasher implements PasswordHasher {
  readonly received: string[] = [];

  async hash(password: string): Promise<string> {
    this.received.push(password);
    return `hash-${this.received.length}`;
  }

  async verify(): Promise<boolean> {
    throw new Error('o cadastro não confere senhas');
  }
}

describe('RegisterUser', () => {
  const input: RegisterUserInput = { name: 'Ana Silva', email: 'ana@example.com', password: 'Senha#123' };
  let users: InMemoryUserRepository;
  let hasher: FakeHasher;
  let registerUser: RegisterUser;

  beforeEach(() => {
    users = new InMemoryUserRepository();
    hasher = new FakeHasher();
    registerUser = new RegisterUser(users, hasher);
  });

  async function failure(overrides: object): Promise<string[]> {
    const error = await registerUser.execute({ ...input, ...overrides }).then(
      () => undefined,
      (reason: unknown) => reason,
    );
    expect(error).toBeInstanceOf(ValidationException);
    return (error as ValidationException).errors.map(item => item.fullCode);
  }

  it('salva o usuário com o hash e devolve só id, nome e e-mail', async () => {
    const output = await registerUser.execute(input);

    expect(hasher.received).toEqual(['Senha#123']);
    expect(users.saved).toHaveLength(1);
    expect(users.saved[0].passwordHash).toBe('hash-1');
    expect(output).toEqual({ id: users.saved[0].id, name: 'Ana Silva', email: 'ana@example.com' });
  });

  it('acusa nome, e-mail e senha juntos, sem gerar hash nem salvar', async () => {
    expect(await failure({ name: '', email: 'ana', password: 'fraca' })).toEqual([
      'user.name.required',
      'user.email.invalid.email',
      'user.password.min.length',
    ]);
    expect(hasher.received).toEqual([]);
    expect(users.saved).toEqual([]);
  });

  it.each(['', '   ', null, undefined])('rejeita a senha vazia: %j', async password => {
    expect(await failure({ password })).toEqual(['user.password.required']);
  });

  it('rejeita um e-mail em uso, mesmo com outras maiúsculas, sem gerar hash', async () => {
    await registerUser.execute(input);
    const again = registerUser.execute({ ...input, email: ' ANA@example.com ' });

    await expect(again).rejects.toThrow(new ConflictError('user.email.already.in.use'));
    expect(hasher.received).toHaveLength(1);
  });

  it('em dois cadastros simultâneos com o mesmo e-mail, só um é salvo', async () => {
    const results = await Promise.allSettled([registerUser.execute(input), registerUser.execute(input)]);

    expect(results.map(result => result.status).sort()).toEqual(['fulfilled', 'rejected']);
    expect(users.saved).toHaveLength(1);
  });
});
