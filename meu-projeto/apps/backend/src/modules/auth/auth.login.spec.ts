import request from 'supertest';
import {
  createAuthApp,
  sessionCookie,
  type AuthApp,
} from '../../../test/auth-app.js';

describe('Login', () => {
  const ana = {
    name: 'Ana Souza',
    email: 'ana@exemplo.com',
    password: 'Senha#123',
  };
  const { email, password } = ana;
  let app: AuthApp['app'];
  let users: AuthApp['users'];

  beforeEach(async () => {
    ({ app, users } = await createAuthApp());
    await post('register', ana).expect(201);
  });
  afterEach(() => app.close());

  const post = (route: string, body?: object) =>
    request(app.getHttpServer()).post(`/auth/${route}`).send(body);
  const me = (cookie = '') =>
    request(app.getHttpServer()).get('/auth/me').set('Cookie', cookie);
  const login = async () => {
    const { headers } = await post('login', { email, password }).expect(200);
    return sessionCookie(headers);
  };

  it('entra, com um cookie que o JavaScript não lê, e responde sem o hash', async () => {
    const { body, headers } = await post('login', {
      email: ' ANA@exemplo.com',
      password,
    }).expect(200);

    const user = { id: users.saved[0].id, name: 'Ana Souza', email };
    expect(body).toEqual(user);
    const [cookie] = headers['set-cookie'] as unknown as string[];
    expect(cookie).toMatch(/^__Host-sid=/);
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/Secure/);
    expect(cookie).toMatch(/SameSite=Lax/);

    const { body: logged } = await me(cookie.split(';')[0]).expect(200);
    expect(logged).toEqual(user);
  });

  it('dá a mesma resposta para senha errada e e-mail inexistente', async () => {
    const wrong = await post('login', { email, password: 'errada' });
    const unknown = await post('login', {
      email: 'ninguem@exemplo.com',
      password,
    });

    expect(wrong.status).toBe(401);
    expect(wrong.body).toMatchObject({ message: 'user.invalid.credentials' });
    expect(unknown.status).toBe(401);
    expect(unknown.body).toEqual(wrong.body);
    expect(wrong.headers['set-cookie']).toBeUndefined();
  });

  it.each([
    ['sem corpo', undefined],
    ['com objetos no lugar de textos', { email: { not: '' }, password: {} }],
  ])('responde 422 %s', async (_, body) => {
    await post('login', body).expect(422);
  });

  it('protege as rotas sem @Public()', async () => {
    await me().expect(401);
    await me('__Host-sid=inventado').expect(401);
    await request(app.getHttpServer()).get('/auth').expect(200);
  });

  it('sai: o cookie antigo deixa de valer', async () => {
    const cookie = await login();
    await post('logout').set('Cookie', cookie).expect(204);

    await me(cookie).expect(401);
    // Sem sessão, sair continua funcionando.
    await post('logout').expect(204);
  });

  it('encerra a sessão se o usuário deixar de existir', async () => {
    const cookie = await login();
    users.saved.length = 0;

    await me(cookie).expect(401);
  });

  it('bloqueia a conta depois de 5 tentativas, sem bloquear as outras', async () => {
    for (let i = 0; i < 5; i += 1) {
      await post('login', { email, password: 'errada' }).expect(401);
    }

    // Nem com a senha certa, nem escrevendo o e-mail de outro jeito.
    await post('login', { email, password }).expect(429);
    await post('login', { email: ' ANA@exemplo.com', password }).expect(429);
    await post('login', { email: 'outra@exemplo.com', password }).expect(401);
  });

  it('limita cada IP a 30 tentativas, mesmo trocando de e-mail', async () => {
    for (let i = 0; i < 30; i += 1) {
      await post('login', { email: `u${i}@exemplo.com`, password }).expect(401);
    }

    await post('login', { email, password }).expect(429);
  });

  describe('chamadas do navegador', () => {
    const from = (origin: string, site: string) =>
      post('login', { email, password })
        .set('Origin', origin)
        .set('Sec-Fetch-Site', site);

    it('aceita o nosso site e libera o cookie para ele', async () => {
      const { headers } = await from(
        'http://localhost:3000',
        'same-site',
      ).expect(200);

      expect(headers['access-control-allow-origin']).toBe(
        'http://localhost:3000',
      );
      expect(headers['access-control-allow-credentials']).toBe('true');
    });

    it('recusa entrar e sair a partir da página de outro site', async () => {
      const cookie = await login();
      const { headers } = await from(
        'https://golpe.exemplo',
        'cross-site',
      ).expect(403);
      expect(headers['set-cookie']).toBeUndefined();

      await post('logout')
        .set('Cookie', cookie)
        .set('Origin', 'https://golpe.exemplo')
        .set('Sec-Fetch-Site', 'cross-site')
        .expect(403);
      await me(cookie).expect(200);
    });
  });
});
