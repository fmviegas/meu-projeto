import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { parseCorsOrigins } from './cors-origins.js';

/**
 * Quem pode chamar a API pelo navegador: só as origens de CORS_ORIGINS. Fica fora do main.ts para
 * os testes usarem a mesma configuração.
 */
export function configureHttp(app: INestApplication): void {
  const origins = parseCorsOrigins(
    app.get(ConfigService).get<string>('CORS_ORIGINS'),
  );
  // credentials: sem ele, o navegador não envia nem guarda o cookie da sessão.
  app.enableCors({ origin: origins, credentials: true });
  // O CORS não impede o envio, só a leitura da resposta. Isto recusa (403) o que altera dados
  // e vem da página de outro site.
  app.enableCsrfProtection({ trustedOrigins: origins });
}
