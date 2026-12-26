import { beforeEach, describe, expect, it } from '@jest/globals';
import { UnauthorizedError, ValidationException } from '@meu-projeto/shared';
import { AuthenticateUser, User, type PasswordHasher, type UserRepository } from '../index';

const ana = new User({ name: 'Ana Silva', email: 'ana@example.com', passwordHash: 'hash:Senha#123' });

class OneUserRepository implements UserRepository {
  readonly searched: string[] = [];

  async findByEmail(email: string): Promise<User | null> {
    this.searched.push(email);
    return email === ana.email ? ana : null;
  }

  async findById(id: string): Promise<User | null> {
    return id === ana.id ? ana : null;
  }

  async create(): Promise<void> {
    throw new Error('o login não cria usuários');
  }
}

class FakeHasher implements PasswordHasher {
  readonly verified: Array<string | null | undefined> = [];

  async hash(password: string): Promise<string> {
    return `hash:${password}`;
  }

  async verify(password: string, hash: string | null | undefined): Promise<boolean> {
    this.verified.push(hash);
    return hash === `hash:${password}`;
  }
}

describe('AuthenticateUser', () => {
  let users: OneUserRepository;
  let hasher: FakeHasher;
  let authenticate: AuthenticateUser;

  beforeEach(() => {
    users = new OneUserRepository();
    hasher = new FakeHasher();
    authenticate = new AuthenticateUser(users, hasher);
  });

  const failure = (input: object): Promise<unknown> =>
    authenticate.execute(input as never).then(
      () => undefined,
      (reason: unknown) => reason,
    );

  it('devolve só id, nome e e-mail, mesmo com outras maiúsculas no e-mail', async () => {
    const output = await authenticate.execute({ email: ' ANA@example.com ', password: 'Senha#123' });

    expect(output).toEqual({ id: ana.id, name: 'Ana Silva', email: 'ana@example.com' });
  });

  it('dá o mesmo erro para senha errada e e-mail inexistente', async () => {
    const errors = [
      await failure({ email: ana.email, password: 'errada' }),
      await failure({ email: 'ninguem@example.com', password: 'Senha#123' }),
    ];

    for (const error of errors) {
      expect(error).toBeInstanceOf(UnauthorizedError);
      expect(error).toHaveProperty('message', 'user.invalid.credentials');
    }
  });

  it('confere a senha mesmo sem usuário, para a resposta levar o mesmo tempo', async () => {
    await failure({ email: 'ninguem@example.com', password: 'Senha#123' });

    expect(hasher.verified).toEqual([undefined]);
  });

  it('recusa mesmo que o hasher aprove uma senha sem usuário', async () => {
    hasher.verify = async () => true;

    expect(await failure({ email: 'ninguem@example.com', password: 'x' })).toBeInstanceOf(UnauthorizedError);
  });

  it('aceita uma senha que hoje seria fraca no cadastro', async () => {
    hasher.verify = async () => true;

    await expect(authenticate.execute({ email: ana.email, password: 'fraca' })).resolves.toHaveProperty('id', ana.id);
  });

  it.each([
    ['sem campos', {}, ['user.email.required', 'user.password.required']],
    ['com vazios', { email: ' ', password: '' }, ['user.email.required', 'user.password.required']],
    ['com e-mail inválido', { email: 'ana', password: 'x' }, ['user.email.invalid.email']],
    [
      'com objetos no lugar de textos',
      { email: { not: '' }, password: { length: 1 } },
      ['user.email.invalid.email', 'user.password.max.length'],
    ],
    ['com senha enorme', { email: ana.email, password: 'x'.repeat(129) }, ['user.password.max.length']],
  ])('acusa os campos %s, sem consultar o banco', async (_, input, codes) => {
    const error = await failure(input);

    expect(error).toBeInstanceOf(ValidationException);
    expect((error as ValidationException).errors.map(item => item.fullCode)).toEqual(codes);
    expect(users.searched).toEqual([]);
    expect(hasher.verified).toEqual([]);
  });
});
