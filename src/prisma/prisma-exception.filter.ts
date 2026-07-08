import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  InternalServerErrorException,
  HttpException,
} from '@nestjs/common';
import { Response } from 'express';
import { Prisma } from '../../generated/prisma/client.js';

interface PostgresError {
  code?: string;
}

interface ErrorResponse {
  statusCode: number;
  message: string;
  error: string;
}

@Catch()
export class PrismaExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      return response.status(status).json(exceptionResponse);
    }

    let errorResponse: ErrorResponse | null = null;

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      errorResponse = this.handleKnownPrismaError(exception);
    } else if (this.hasPostgresCause(exception)) {
      errorResponse = this.handlePostgresError(exception.cause);
    }

    if (errorResponse) {
      return response.status(errorResponse.statusCode).json(errorResponse);
    }

    console.error('[PrismaExceptionFilter] Unhandled exception:', exception);

    const internalError = new InternalServerErrorException(
      'Internal server error',
    );

    response
      .status(internalError.getStatus())
      .json(internalError.getResponse());
  }

  private handleKnownPrismaError(
    exception: Prisma.PrismaClientKnownRequestError,
  ): ErrorResponse {
    switch (exception.code) {
      case 'P2002':
        return {
          statusCode: 409,
          message: 'Duplicate field value.',
          error: 'Conflict',
        };

      case 'P2025':
        return {
          statusCode: 404,
          message: 'Record not found.',
          error: 'Not Found',
        };

      case 'P2003':
        return {
          statusCode: 409,
          message:
            'Cannot delete record because it is related to another record.',
          error: 'Conflict',
        };

      default:
        return {
          statusCode: 400,
          message: 'Database request error.',
          error: 'Bad Request',
        };
    }
  }

  private hasPostgresCause(
    exception: unknown,
  ): exception is { cause: PostgresError } {
    return (
      typeof exception === 'object' &&
      exception !== null &&
      'cause' in exception &&
      typeof exception.cause === 'object' &&
      exception.cause !== null
    );
  }

  private handlePostgresError(cause: PostgresError): ErrorResponse | null {
    switch (cause.code) {
      case '23505':
        return {
          statusCode: 409,
          message: 'Duplicate field value.',
          error: 'Conflict',
        };

      case '23503':
      case '23001':
        return {
          statusCode: 409,
          message:
            'Cannot delete record because it is related to another record.',
          error: 'Conflict',
        };

      case '23502':
        return {
          statusCode: 400,
          message: 'Required field is missing.',
          error: 'Bad Request',
        };

      case '23514':
        return {
          statusCode: 400,
          message: 'Invalid data for this field.',
          error: 'Bad Request',
        };

      default:
        return null;
    }
  }
}
