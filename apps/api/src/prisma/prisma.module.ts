import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

/** Global module that provides the single `PrismaService`. */
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
