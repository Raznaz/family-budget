import { INestApplication, ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';

/**
 * Applies the global HTTP setup: `/api` prefix, cookie parsing and `ValidationPipe`.
 * Shared by `main.ts` and e2e tests, so tests exercise the production setup.
 *
 * @param app - Application to configure.
 * @returns Nothing. Once configured, invalid input is answered with 400.
 */
export function configureApp(app: INestApplication) {
  app.setGlobalPrefix('api');
  app.use(cookieParser());
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
}
