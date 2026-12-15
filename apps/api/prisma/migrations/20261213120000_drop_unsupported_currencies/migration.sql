-- Currencies outside the supported list (RUB, PLN) are gone: move those users to UAH.
UPDATE "User" SET "currency" = 'UAH' WHERE "currency" NOT IN ('UAH', 'USD', 'EUR');
