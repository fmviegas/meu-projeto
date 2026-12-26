import { STATUS_CODES } from 'node:http';
import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus, Logger } from '@nestjs/common';
import { DomainError, ValidationException } from '@meu-projeto/shared';
import type { Response } from 'express';

export interface FieldErrorBody {
  field: string | undefined;
  code: string | undefined;
  fullCode: string;
}

export interface DomainErrorBody {
  statusCode: number;
  message: string;
  error: string;
  errors?: FieldErrorBody[];
}

/**
 * Transforma os erros do pacote shared (DomainError e subclasses) em respostas HTTP
 * com o statusCode do próprio erro, no formato padrão do Nest: { statusCode, message, error }.
 * Uma ValidationException também leva a lista `errors`, com um item por falha de campo.
 * HttpException e outros erros não passam por aqui: o Nest continua tratando esses.
 */
@Catch(DomainError)
export class DomainErrorFilter implements ExceptionFilter<DomainError> {
  private readonly logger = new Logger(DomainErrorFilter.name);

  catch(exception: DomainError, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    response.status(this.statusOf(exception)).json(this.toBody(exception));
  }

  toBody(exception: DomainError): DomainErrorBody {
    const statusCode = this.statusOf(exception);
    const error = STATUS_CODES[statusCode] ?? 'Error';

    if (statusCode >= 500) {
      // Erro interno: registra no log e não expõe a mensagem para quem chamou.
      this.logger.error(exception);
      return { statusCode, message: 'Internal server error', error };
    }

    const body: DomainErrorBody = { statusCode, message: exception.message, error };
    if (exception instanceof ValidationException) {
      body.errors = exception.errors.map(item => ({
        field: item.fieldCode,
        code: item.errorCode,
        fullCode: item.fullCode,
      }));
    }
    return body;
  }

  /** Um statusCode fora da faixa de erro HTTP (400 a 599) vira 500. */
  private statusOf(exception: DomainError): number {
    const { statusCode } = exception;
    return Number.isInteger(statusCode) && statusCode >= 400 && statusCode <= 599
      ? statusCode
      : HttpStatus.INTERNAL_SERVER_ERROR;
  }
}
