// ISO 4217 codes the app supports. To add a currency, append its code here:
// User.currency is a plain CHAR(3), so no migration is needed.
export const SUPPORTED_CURRENCIES = ['UAH', 'USD', 'EUR', 'PLN'] as const;

export type SupportedCurrency = (typeof SUPPORTED_CURRENCIES)[number];

// Keep in sync with `User.currency @default(...)` in schema.prisma
// (Prisma cannot import it); the currencies e2e test guards the match.
export const DEFAULT_CURRENCY: SupportedCurrency = 'UAH';
