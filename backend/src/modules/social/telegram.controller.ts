import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
} from 'class-validator';
import type { Request } from 'express';
import type { TUserPublic } from '../../common/types/user.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { TelegramService } from './telegram.service.js';

type AuthenticatedRequest = Request & { user: TUserPublic };

class ChatDto {
  @IsString() @Matches(/^-[1-9]\d{0,15}$/) chatId: string;
}

export class PublishDto extends ChatDto {
  @IsUUID('4') id: string;
  @IsString() @MaxLength(4096) text: string;
  @IsOptional() @IsUUID() dialogId?: string;
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @ArrayUnique()
  @IsUUID(undefined, { each: true })
  photoIds?: string[];
}

@Controller('social/telegram')
@UseGuards(JwtAuthGuard)
export class TelegramController {
  constructor(private readonly service: TelegramService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  status(@Req() req: AuthenticatedRequest) {
    return this.service.status(req.user.id);
  }

  @Post('start')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  start(@Req() req: AuthenticatedRequest) {
    return this.service.start(req.user.id);
  }

  @Post('confirm')
  @HttpCode(200)
  confirm(@Req() req: AuthenticatedRequest, @Body() dto: ChatDto) {
    return this.service.confirm(req.user.id, dto.chatId);
  }

  @Post('check')
  @HttpCode(200)
  check(@Req() req: AuthenticatedRequest, @Body() dto: ChatDto) {
    return this.service.check(req.user.id, dto.chatId);
  }

  @Post('disconnect')
  @HttpCode(200)
  disconnect(@Req() req: AuthenticatedRequest) {
    return this.service.disconnect(req.user.id);
  }

  @Post('publish')
  @HttpCode(200)
  publish(@Req() req: AuthenticatedRequest, @Body() dto: PublishDto) {
    const text = dto.text.trim();
    if (!text) throw new BadRequestException('Введите текст поста.');
    return this.service.publish(
      req.user.id,
      dto.id,
      dto.chatId,
      text,
      dto.dialogId,
      dto.photoIds ?? [],
    );
  }
}
