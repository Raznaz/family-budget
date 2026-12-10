import { Controller, Get } from '@nestjs/common';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { DEFAULT_CURRENCY, SUPPORTED_CURRENCIES } from './currencies.constants';

const names = new Intl.DisplayNames('ru', { type: 'currency' });

@ApiTags('currencies')
@ApiCookieAuth('access_token')
@Controller('currencies')
export class CurrenciesController {
  @Get()
  list() {
    return {
      default: DEFAULT_CURRENCY,
      currencies: SUPPORTED_CURRENCIES.map((code) => ({
        code,
        name: names.of(code) ?? code,
      })),
    };
  }
}
