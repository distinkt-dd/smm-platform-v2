import {
  Body,
  Controller,
  HttpCode,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import type { TUserPublic } from '../../common/types/user.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { GeneratePostDto } from './dto/generate-post.dto.js';
import { PostGenerationService } from './post-generation.service.js';

@Controller('me/dialogs')
@UseGuards(JwtAuthGuard)
export class GeneratePostController {
  constructor(private readonly generation: PostGenerationService) {}

  @Post(':id/post-generation')
  @HttpCode(200)
  async generate(
    @Param(
      'id',
      new ParseUUIDPipe({
        exceptionFactory: () => new NotFoundException('Диалог не найден!'),
      }),
    )
    id: string,
    @Body() dto: GeneratePostDto,
    @Req() req: Request & { user: TUserPublic },
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.generation.generate(req.user.id, id, dto);
    if (result.status === 'pending') res.status(202);
    return result;
  }
}
