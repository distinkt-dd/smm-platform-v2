import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { TUserPublic } from '../../common/types/user.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { ChatService } from './chat.service.js';
import { CreateMessageDto } from './dto/create-message.dto.js';

/**
 * `id` диалога приходит из пути. По контракту битый `id` неотличим от
 * отсутствующего или чужого диалога, поэтому проверка `uuid` тоже отвечает
 * `404`, а не `400` валидации.
 */
const DIALOG_ID_PIPE = new ParseUUIDPipe({
  exceptionFactory: () => new NotFoundException('Диалог не найден!'),
});

@Controller('me/dialogs')
@UseGuards(JwtAuthGuard)
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Get()
  listDialogs(@Req() req: Request & { user: TUserPublic }) {
    return this.chatService.listDialogs(req.user.id);
  }

  /**
   * Создаёт диалог вместе с первым сообщением. Повтор с тем же `clientId`
   * возвращает `200` и сохранённые записи, новый диалог при этом не создаётся.
   */
  @Post()
  async createDialog(
    @Body() dto: CreateMessageDto,
    @Req() req: Request & { user: TUserPublic },
    @Res({ passthrough: true }) res: Response,
  ) {
    const { replayed, dialog, message } = await this.chatService.createDialog(
      req.user.id,
      dto,
    );

    if (replayed) {
      res.status(200);
    }

    return { dialog, message };
  }

  @Get(':id/messages')
  listMessages(
    @Param('id', DIALOG_ID_PIPE) id: string,
    @Req() req: Request & { user: TUserPublic },
  ) {
    return this.chatService.listMessages(req.user.id, id);
  }

  /** Повтор с тем же `clientId` возвращает уже сохранённое сообщение и `200`. */
  @Post(':id/messages')
  async addMessage(
    @Param('id', DIALOG_ID_PIPE) id: string,
    @Body() dto: CreateMessageDto,
    @Req() req: Request & { user: TUserPublic },
    @Res({ passthrough: true }) res: Response,
  ) {
    const { message, replayed } = await this.chatService.addMessage(
      req.user.id,
      id,
      dto,
    );

    if (replayed) {
      res.status(200);
    }

    return message;
  }
}
