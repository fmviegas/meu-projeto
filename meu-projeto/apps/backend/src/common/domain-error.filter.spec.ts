import { Controller, Get, INestApplication, Logger, NotFoundException } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { Test } from '@nestjs/testing';
import {
  ConflictError,
  DomainError,
  EmailRule,
  NotFoundError,
  RequiredRule,
  UnauthorizedError,
  ValidationError,
  Validator,
} from '@meu-projeto/shared';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../app.module.js';

class OddStatusError extends DomainError {
  override readonly statusCode: number = 200;
}

@Public()
@Controller('filter-test')
class ThrowingController {
  @Get('validation')
  validation() {
    Validator.validate([
      { fieldCode: 'user.name', value: '', rules: [new RequiredRule()] },
      { fieldCode: 'user.email', value: 'ana', rules: [new RequiredRule(), new EmailRule()] },
    ]);
  }

  @Get('validation-error')
  validationError() {
    throw new ValidationError('Cadastro inválido');
  }

  @Get('not-found')
  notFound() {
    throw new NotFoundError('Usuário não encontrado');
  }

  @Get('conflict')
  conflict() {
    throw new ConflictError('E-mail já cadastrado');
  }

  @Get('unauthorized')
  unauthorized() {
    throw new UnauthorizedError();
  }

  @Get('domain')
  domain() {
    throw new DomainError('detalhe interno do banco');
  }

  @Get('odd-status')
  oddStatus() {
    throw new OddStatusError('status fora da faixa');
  }

  @Get('nest')
  nest() {
    throw new NotFoundException('Exceção do Nest');
  }
}

describe('DomainErrorFilter', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [ThrowingController],
    }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const get = (path: string) => request(app.getHttpServer()).get(`/filter-test/${path}`);

  it('responde 422 com todas as falhas de campo de uma ValidationException', async () => {
    const res = await get('validation').expect(422);

    expect(res.body).toEqual({
      statusCode: 422,
      message: 'Validation failed',
      error: 'Unprocessable Entity',
      errors: [
        { field: 'user.name', code: 'required', fullCode: 'user.name.required' },
        { field: 'user.email', code: 'invalid.email', fullCode: 'user.email.invalid.email' },
      ],
    });
  });

  it.each([
    ['validation-error', 422, 'Cadastro inválido', 'Unprocessable Entity'],
    ['not-found', 404, 'Usuário não encontrado', 'Not Found'],
    ['conflict', 409, 'E-mail já cadastrado', 'Conflict'],
    ['unauthorized', 401, 'Unauthorized', 'Unauthorized'],
  ])('responde /%s com o statusCode e a mensagem do erro', async (path, statusCode, message, error) => {
    const res = await get(path).expect(statusCode);

    expect(res.body).toEqual({ statusCode, message, error });
  });

  it('responde 500 sem expor a mensagem de um DomainError interno, e registra no log', async () => {
    const log = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

    const res = await get('domain').expect(500);

    expect(res.body).toEqual({
      statusCode: 500,
      message: 'Internal server error',
      error: 'Internal Server Error',
    });
    expect(log).toHaveBeenCalledWith(expect.any(DomainError));
  });

  it('trata como 500 um statusCode fora da faixa de erro HTTP', async () => {
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

    const res = await get('odd-status').expect(500);

    expect(res.body.message).toBe('Internal server error');
  });

  it('não muda as exceções do próprio Nest', async () => {
    const res = await get('nest').expect(404);

    expect(res.body).toEqual({ statusCode: 404, message: 'Exceção do Nest', error: 'Not Found' });
  });
});
