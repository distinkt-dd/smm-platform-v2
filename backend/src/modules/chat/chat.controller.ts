import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  Res,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import type { Request, Response } from 'express';
import { TUserPublic } from '../../common/types/user.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { ATTACHMENT_LIMITS } from './attachment-rules.js';
import { ChatService } from './chat.service.js';
import { CreateDialogDto } from './dto/create-dialog.dto.js';
import { CreateMessageDto } from './dto/create-message.dto.js';
import { UpdateMessageDto } from './dto/update-message.dto.js';
import { UpdateDialogDto } from './dto/update-dialog.dto.js';
import type { UploadedAttachment } from './types/chat.js';

/**
 * `id` диалога приходит из пути. По контракту битый `id` неотличим от
 * отсутствующего или чужого диалога, поэтому проверка `uuid` тоже отвечает
 * `404`, а не `400` валидации.
 */
const DIALOG_ID_PIPE = new ParseUUIDPipe({
  exceptionFactory: () => new NotFoundException('Диалог не найден!'),
});

/**
 * Файлы сообщения: до десяти фото и не больше трёх файлов. Лимит размера здесь —
 * верхний (20 МБ); отдельный лимит фото в 10 МБ проверяет сервис, чтобы
 * вернуть понятный текст вместо ошибки multer.
 */
const MESSAGE_FILES_INTERCEPTOR = FileFieldsInterceptor(
  [
    { name: 'photo', maxCount: ATTACHMENT_LIMITS.photosPerDialog },
    { name: 'files', maxCount: 3 },
  ],
  { limits: { fileSize: 20 * 1024 * 1024, files: ATTACHMENT_LIMITS.photosPerDialog + ATTACHMENT_LIMITS.filesPerMessage } },
);

/** Поля файла, которые нужны сервису: multer держит содержимое в памяти. */
type UploadedFile = {
  buffer: Buffer;
  originalname: string;
  mimetype: string;
  size: number;
};

function toUpload(file: UploadedFile): UploadedAttachment {
  return {
    buffer: file.buffer,
    fileName: file.originalname,
    mimeType: file.mimetype,
    size: file.size,
  };
}

@Controller('me/dialogs')
@UseGuards(JwtAuthGuard)
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Get()
  listDialogs(@Req() req: Request & { user: TUserPublic }) {
    return this.chatService.listDialogs(req.user.id);
  }

  @Post()
  createDialog(
    @Body() dto: CreateDialogDto,
    @Req() req: Request & { user: TUserPublic },
  ) {
    return this.chatService.createDialog(req.user.id, dto);
  }

  @Patch(':id')
  updateDialog(
    @Param('id', DIALOG_ID_PIPE) id: string,
    @Body() dto: UpdateDialogDto,
    @Req() req: Request & { user: TUserPublic },
  ) {
    return this.chatService.updateDialog(req.user.id, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  removeDialog(
    @Param('id', DIALOG_ID_PIPE) id: string,
    @Req() req: Request & { user: TUserPublic },
  ) {
    return this.chatService.removeDialog(req.user.id, id);
  }

  @Patch(':id/messages/:messageId')
  updateMessage(
    @Param('id', DIALOG_ID_PIPE) id: string,
    @Param(
      'messageId',
      new ParseUUIDPipe({
        exceptionFactory: () => new NotFoundException('Сообщение не найдено!'),
      }),
    )
    messageId: string,
    @Body() dto: UpdateMessageDto,
    @Req() req: Request & { user: TUserPublic },
  ) {
    return this.chatService.updateMessage(req.user.id, id, messageId, dto.text);
  }

  @Get(':id/messages')
  listMessages(
    @Param('id', DIALOG_ID_PIPE) id: string,
    @Req() req: Request & { user: TUserPublic },
  ) {
    return this.chatService.listMessages(req.user.id, id);
  }

  /**
   * Добавляет сообщение с вложениями. Повтор с тем же `clientId` возвращает
   * уже сохранённое сообщение и `200`; новые файлы при повторе не сохраняются.
   */
  @Post(':id/messages')
  @UseInterceptors(MESSAGE_FILES_INTERCEPTOR)
  async addMessage(
    @Param('id', DIALOG_ID_PIPE) id: string,
    @Body() dto: CreateMessageDto,
    @UploadedFiles()
    uploads: { photo?: UploadedFile[]; files?: UploadedFile[] },
    @Req() req: Request & { user: TUserPublic },
    @Res({ passthrough: true }) res: Response,
  ) {
    const { message, replayed } = await this.chatService.sendMessage(
      req.user.id,
      id,
      dto,
      {
        photos: (uploads?.photo ?? []).map(toUpload),
        files: (uploads?.files ?? []).map(toUpload),
      },
    );

    if (replayed) {
      res.status(200);
    }

    return message;
  }
}
