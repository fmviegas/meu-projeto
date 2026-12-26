import 'dotenv/config';
import { defineConfig as ormConfig } from '@prisma/orm-postgres/config';
import { definePrismaConfig } from 'prisma/config';

export default definePrismaConfig({
  orm: ormConfig({
    // Todos os arquivos .prisma da pasta formam um contrato só: um por módulo (auth.prisma...).
    contract: './src/prisma/*.prisma',
    db: {
      connection: process.env['DATABASE_URL']!,
    },
  }),
});
