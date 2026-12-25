import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client';

/** The application's Prisma client, with one connection lifecycle. */
@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  /**
   * @param config - Source of `DATABASE_URL`.
   * @throws {TypeError} At startup: `DATABASE_URL` is not set.
   */
  constructor(config: ConfigService) {
    super({
      adapter: new PrismaPg({
        connectionString: config.getOrThrow<string>('DATABASE_URL'),
      }),
    });
  }

  /**
   * Connects to the database when the module starts.
   *
   * @returns A promise that resolves once connected.
   * @throws {Error} `$connect` fails with a Prisma error, which stops the startup.
   */
  async onModuleInit() {
    await this.$connect();
  }

  /**
   * Disconnects from the database on shutdown.
   *
   * @returns A promise that resolves once disconnected.
   */
  async onModuleDestroy() {
    await this.$disconnect();
  }
}
