import { Body, Controller, Patch } from '@nestjs/common';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/current-user.decorator';
import { UpdateCurrencyDto } from './dto/update-currency.dto';
import { toPublicUser, type PublicUser } from './public-user';
import { UsersService } from './users.service';

@ApiTags('users')
@ApiCookieAuth('access_token')
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  // Changes the display currency only; stored amounts are not converted.
  @Patch('me/currency')
  async updateCurrency(
    @CurrentUser() user: PublicUser,
    @Body() dto: UpdateCurrencyDto,
  ) {
    return toPublicUser(await this.users.updateCurrency(user.id, dto.currency));
  }
}
