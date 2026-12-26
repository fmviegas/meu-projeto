import { parseCorsOrigins } from './cors-origins.js';

describe('parseCorsOrigins', () => {
  it.each([undefined, '', ' , '])('usa o frontend local quando a variável é %j', (value) => {
    expect(parseCorsOrigins(value)).toEqual(['http://localhost:3000']);
  });

  it('separa por vírgula e tira espaços e a barra do fim', () => {
    expect(parseCorsOrigins('https://app.exemplo.com/, https://admin.exemplo.com')).toEqual([
      'https://app.exemplo.com',
      'https://admin.exemplo.com',
    ]);
  });
});
