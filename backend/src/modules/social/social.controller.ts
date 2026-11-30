import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import {
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';
import { createHash, randomBytes } from 'node:crypto';
import type { Request, Response } from 'express';
import type { TUserPublic } from '../../common/types/user.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { readCookie } from '../auth/strategies/jwt.strategy.js';
import { SocialService, type VkRequestUser } from './social.service.js';

class CompleteVkDto {
  @IsString() @MinLength(20) @MaxLength(200) state: string;
  @IsOptional() @IsString() @MaxLength(4096) code?: string;
  @IsOptional() @IsString() @MaxLength(4096) deviceId?: string;
  @IsOptional() @IsString() @MaxLength(200) error?: string;
}

class ConfirmVkDto {
  @IsUUID() id: string;
}

type AuthenticatedRequest = Request & { user: TUserPublic };
const bindingCookie = 'vk_binding';

function vkUser(
  request: AuthenticatedRequest,
  browser = readCookie(request, bindingCookie) ?? '',
): VkRequestUser {
  const token = readCookie(request, 'access_token');
  if (!token) throw new UnauthorizedException('Войдите в аккаунт в браузере');

  return {
    userId: request.user.id,
    sessionHash: createHash('sha256').update(token).digest('hex'),
    browser,
  };
}

@Controller('social/vk')
@UseGuards(JwtAuthGuard)
export class SocialController {
  constructor(private readonly social: SocialService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  status(@Req() request: AuthenticatedRequest) {
    return this.social.status(vkUser(request));
  }

  @Post('start')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  async start(
    @Req() request: AuthenticatedRequest,
    @Res({ passthrough: true }) response: Response,
  ) {
    const browser = randomBytes(32).toString('base64url');
    const result = await this.social.start(vkUser(request, browser));
    response.cookie(bindingCookie, browser, {
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 600_000,
    });
    return result;
  }

  @Post('complete')
  @HttpCode(200)
  complete(@Req() request: AuthenticatedRequest, @Body() dto: CompleteVkDto) {
    return this.social.complete(vkUser(request), dto);
  }

  @Post('confirm')
  @HttpCode(200)
  confirm(@Req() request: AuthenticatedRequest, @Body() dto: ConfirmVkDto) {
    return this.social.confirm(vkUser(request), dto.id);
  }

  @Post('cancel')
  @HttpCode(200)
  cancel(@Req() request: AuthenticatedRequest) {
    return this.social.cancel(vkUser(request));
  }

  @Post('check')
  @HttpCode(200)
  check(@Req() request: AuthenticatedRequest) {
    return this.social.check(vkUser(request));
  }

  @Post('disconnect')
  @HttpCode(200)
  disconnect(@Req() request: AuthenticatedRequest) {
    return this.social.disconnect(vkUser(request));
  }
}
