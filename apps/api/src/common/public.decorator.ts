import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/**
 * Opts a handler or controller out of the global `JwtAuthGuard`.
 *
 * @returns The decorator that sets the `isPublic` metadata. Throws nothing.
 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
