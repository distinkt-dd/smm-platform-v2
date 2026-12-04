import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { IsISO8601, Matches } from 'class-validator';
import type { Request } from 'express';
import type { TUserPublic } from '../../common/types/user.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { ScheduledPublicationService } from './scheduled-publication.service.js';
import { PublishDto } from './telegram.controller.js';

type AuthenticatedRequest = Request & { user: TUserPublic };

class RangeDto {
  @IsISO8601({ strict: true }) @Matches(/Z$/) from: string;
  @IsISO8601({ strict: true }) @Matches(/Z$/) to: string;
}

class ScheduleDto extends PublishDto {
  @IsISO8601({ strict: true }) @Matches(/Z$/) scheduledAt: string;
}

@Controller('social/telegram/scheduled')
@UseGuards(JwtAuthGuard)
export class ScheduledPublicationController {
  constructor(private readonly schedules: ScheduledPublicationService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  list(@Req() req: AuthenticatedRequest, @Query() range: RangeDto) {
    return this.schedules.list(
      req.user.id,
      new Date(range.from),
      new Date(range.to),
    );
  }

  @Post()
  create(@Req() req: AuthenticatedRequest, @Body() dto: ScheduleDto) {
    return this.schedules.create(req.user.id, dto, new Date(dto.scheduledAt));
  }

  @Delete(':id')
  cancel(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    return this.schedules.cancel(req.user.id, id);
  }
}
