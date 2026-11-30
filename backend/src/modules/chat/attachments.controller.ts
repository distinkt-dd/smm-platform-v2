import {
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { TUserPublic } from '../../common/types/user.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { ChatService } from './chat.service.js';

/** Битый `id` вложения неотличим от отсутствующего или чужого. */
const ATTACHMENT_ID_PIPE = new ParseUUIDPipe({
  exceptionFactory: () => new NotFoundException('Вложение не найдено!'),
});

/**
 * Выдача файлов вложений. Маршрут защищён сессией и проверяет владельца через
 * сообщение и диалог: чужой файл не открывается по прямой ссылке. Фото
 * показываются в браузере, остальные файлы скачиваются.
 */
@Controller('me/attachments')
@UseGuards(JwtAuthGuard)
export class AttachmentsController {
  constructor(private readonly chatService: ChatService) {}

  @Get(':id')
  async download(
    @Param('id', ATTACHMENT_ID_PIPE) id: string,
    @Req() req: Request & { user: TUserPublic },
    @Res() res: Response,
  ) {
    const { attachment, stream } = await this.chatService.openAttachment(
      req.user.id,
      id,
    );

    res.setHeader('Content-Type', attachment.mimeType);
    res.setHeader('Content-Length', attachment.size);
    res.setHeader(
      'Content-Disposition',
      contentDisposition(
        attachment.fileName,
        attachment.kind === 'PHOTO',
      ),
    );
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, max-age=3600');

    stream.on('error', () => res.destroy());
    stream.pipe(res);
  }
}

/**
 * Имя файла в заголовке: ASCII-запасной вариант и RFC 5987 для кириллицы.
 * Кавычки и обратный слэш не должны ломать параметр `filename`.
 */
function contentDisposition(fileName: string, inline: boolean): string {
  const ascii = fileName.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_');
  const encoded = encodeURIComponent(fileName).replace(
    /['()*]/g,
    (symbol) => `%${symbol.charCodeAt(0).toString(16).toUpperCase()}`,
  );

  return `${inline ? 'inline' : 'attachment'}; filename="${ascii}"; filename*=UTF-8''${encoded}`;
}
