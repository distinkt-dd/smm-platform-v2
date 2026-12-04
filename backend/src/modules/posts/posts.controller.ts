import {
  Body,
  Controller,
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
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { TUserPublic } from '../../common/types/user.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CreatePostDto } from './dto/create-post.dto.js';
import { UpdatePostDto } from './dto/update-post.dto.js';
import { PostsService } from './posts.service.js';

/**
 * `id` поста приходит из пути. По контракту #45 битый `id` неотличим от
 * отсутствующего или чужого поста, поэтому проверка `uuid` тоже отвечает
 * `404`, а не `400` валидации.
 */
const POST_ID_PIPE = new ParseUUIDPipe({
  exceptionFactory: () => new NotFoundException('Пост не найден!'),
});

@Controller('me/posts')
@UseGuards(JwtAuthGuard)
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  @Get()
  listPosts(@Req() req: Request & { user: TUserPublic }) {
    return this.postsService.listPosts(req.user.id);
  }

  /**
   * Создаёт пост. Повтор с тем же `clientId` возвращает `200` и сохранённый
   * пост вместо `201` и дубля.
   */
  @Post()
  async createPost(
    @Body() dto: CreatePostDto,
    @Req() req: Request & { user: TUserPublic },
    @Res({ passthrough: true }) res: Response,
  ) {
    const { post, replayed } = await this.postsService.createPost(
      req.user.id,
      dto,
    );

    if (replayed) {
      res.status(HttpStatus.OK);
    }

    return post;
  }

  @Get(':id')
  getPost(
    @Param('id', POST_ID_PIPE) id: string,
    @Req() req: Request & { user: TUserPublic },
  ) {
    return this.postsService.getPost(req.user.id, id);
  }

  @Patch(':id')
  updatePost(
    @Param('id', POST_ID_PIPE) id: string,
    @Body() dto: UpdatePostDto,
    @Req() req: Request & { user: TUserPublic },
  ) {
    return this.postsService.updatePost(req.user.id, id, dto);
  }

  /** Одобряет пост. Повтор отвечает `200` и сохранённым постом. */
  @Post(':id/approve')
  @HttpCode(HttpStatus.OK)
  approvePost(
    @Param('id', POST_ID_PIPE) id: string,
    @Req() req: Request & { user: TUserPublic },
  ) {
    return this.postsService.approvePost(req.user.id, id);
  }
}
