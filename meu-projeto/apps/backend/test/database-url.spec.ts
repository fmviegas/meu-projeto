import { testDatabaseUrl } from './database-url.js';

describe('testDatabaseUrl', () => {
  it('usa outro banco no mesmo servidor', () => {
    expect(testDatabaseUrl('postgresql://u:s@localhost:5600/loja')).toBe(
      'postgresql://u:s@localhost:5600/loja_test',
    );
    expect(testDatabaseUrl('postgresql://u:s@localhost:5600/loja_test')).toBe(
      'postgresql://u:s@localhost:5600/loja_test',
    );
  });

  it('recusa um servidor que não seja desta máquina', () => {
    expect(() =>
      testDatabaseUrl('postgresql://u:s@db.exemplo.com/loja'),
    ).toThrow('localhost');
    // O pg aceita o servidor também como parâmetro, que valeria mais que o do endereço.
    expect(() =>
      testDatabaseUrl('postgresql://u:s@localhost/loja?host=db.exemplo.com'),
    ).toThrow('host');
    expect(() => testDatabaseUrl(undefined)).toThrow('DATABASE_URL');
  });
});
