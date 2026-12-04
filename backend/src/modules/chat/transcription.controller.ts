import {
  BadRequestException,
  Controller,
  HttpCode,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { PolzaClient } from '../ai/polza.client.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

const audioExtensions: Readonly<Record<string, string>> = {
  'audio/webm': 'webm',
  'audio/mp4': 'mp4',
  'audio/ogg': 'ogg',
};

@Controller('me/dialogs')
@UseGuards(JwtAuthGuard)
export class TranscriptionController {
  constructor(private readonly polza: PolzaClient) {}

  @Post('transcription')
  @HttpCode(200)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 10 * 1024 * 1024, files: 1, fields: 0 },
    }),
  )
  async transcribe(
    @UploadedFile() file?: { mimetype: string; buffer: Buffer },
  ): Promise<{ text: string }> {
    if (!file?.buffer.length) {
      throw new BadRequestException('Запись пуста. Запишите голос ещё раз.');
    }
    const mimeType = file.mimetype.split(';', 1)[0].toLowerCase();
    const extension = audioExtensions[mimeType];
    if (!Object.hasOwn(audioExtensions, mimeType)) {
      throw new BadRequestException('Поддерживаются записи WebM, MP4 и Ogg.');
    }
    const audio = new Blob([Uint8Array.from(file.buffer)], { type: mimeType });
    return {
      text: await this.polza.transcribe(audio, 'recording.' + extension),
    };
  }
}
