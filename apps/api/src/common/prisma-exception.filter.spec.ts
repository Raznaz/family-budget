import { ArgumentsHost } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaExceptionFilter } from './prisma-exception.filter';

function run(code: string) {
  const json = jest.fn();
  const status = jest.fn().mockReturnValue({ json });
  const host = {
    switchToHttp: () => ({ getResponse: () => ({ status }) }),
  } as unknown as ArgumentsHost;
  const error = new Prisma.PrismaClientKnownRequestError('boom', {
    code,
    clientVersion: 'test',
  });
  new PrismaExceptionFilter().catch(error, host);
  return { status, json };
}

describe('PrismaExceptionFilter', () => {
  it.each([
    ['P2002', 409],
    ['P2003', 409],
    ['P2025', 404],
    ['P2999', 500],
  ])('maps %s to %i', (code, expected) => {
    const { status, json } = run(code);
    expect(status).toHaveBeenCalledWith(expected);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: expected }),
    );
  });
});
