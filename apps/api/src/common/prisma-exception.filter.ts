import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
} from '@nestjs/common';
import type { Response } from 'express';
import { Prisma } from '../generated/prisma/client';

const STATUS_BY_CODE: Record<string, { status: HttpStatus; message: string }> =
  {
    P2002: { status: HttpStatus.CONFLICT, message: 'Resource already exists' },
    P2003: {
      status: HttpStatus.CONFLICT,
      message: 'Resource is referenced by other data',
    },
    P2025: { status: HttpStatus.NOT_FOUND, message: 'Resource not found' },
  };

/**
 * Single place that maps database errors to HTTP responses: P2002 and P2003 to
 * 409, P2025 to 404, any other known request error to 500.
 */
@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter implements ExceptionFilter {
  /**
   * Writes the JSON error response for a Prisma error.
   *
   * @param exception - Known request error from Prisma.
   * @param host - Context of the failed request.
   * @returns Nothing; the response is sent as `{ statusCode, message, error }`.
   */
  catch(exception: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    const mapped = STATUS_BY_CODE[exception.code] ?? {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Internal server error',
    };
    host.switchToHttp().getResponse<Response>().status(mapped.status).json({
      statusCode: mapped.status,
      message: mapped.message,
      error: HttpStatus[mapped.status],
    });
  }
}
