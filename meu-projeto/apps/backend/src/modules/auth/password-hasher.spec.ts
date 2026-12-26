import type { PasswordHasher as DomainPasswordHasher } from '@meu-projeto/auth';
import { PasswordHasher } from '@nestjs/authentication';
import { Test } from '@nestjs/testing';
import { AuthModule } from './auth.module.js';

describe('PasswordHasher', () => {
  // O custo real leva uns 0,4 s por hash: só o primeiro teste precisa dele.
  // Num CI ocupado, os três hashes dele já passaram dos 5 s padrão do Vitest.
  const realCostTimeout = 30_000;
  const cheap = new PasswordHasher({ logN: 10 });

  it('cumpre a interface do domínio e gera scrypt com o custo recomendado', async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AuthModule] }).compile();
    const hasher = moduleRef.get(PasswordHasher);
    // O tipo garante, na compilação, que o RegisterUser aceita esta implementação.
    const domainHasher: DomainPasswordHasher = hasher;
    const hash = await domainHasher.hash('Senha#123');

    expect(hash).toMatch(/^\$scrypt\$ln=17,r=8,p=1\$/);
    expect(hash).not.toContain('Senha#123');
    expect(await hasher.verify('Senha#123', hash)).toBe(true);
    expect(await hasher.verify('senha#123', hash)).toBe(false);
  }, realCostTimeout);

  it('gera um hash diferente a cada vez, por causa do salt', async () => {
    expect(await cheap.hash('Senha#123')).not.toBe(await cheap.hash('Senha#123'));
  });

  it('considera a senha inteira, até os 128 caracteres aceitos no cadastro', async () => {
    const start = 'Aa1#'.padEnd(127, 'x');
    const hash = await cheap.hash(`${start}1`);

    expect(await cheap.verify(`${start}1`, hash)).toBe(true);
    expect(await cheap.verify(`${start}2`, hash)).toBe(false);
  });
});
