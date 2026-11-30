import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { WorkType } from '../../../generated/prisma/enums.js';

/**
 * Тело создания диалога: пользователь задаёт название, необязательное
 * описание и тип работы, которую будет вести в этом диалоге.
 */
export class CreateDialogDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'Название диалога должно быть строкой!' })
  @MinLength(3, { message: 'Название диалога не должно быть меньше 3 символов!' })
  @MaxLength(60, { message: 'Название диалога не должно превышать 60 символов!' })
  title: string;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'Описание диалога должно быть строкой!' })
  @MaxLength(500, { message: 'Описание диалога не должно превышать 500 символов!' })
  description?: string;

  @IsEnum(WorkType, {
    message: 'Тип работы должен быть POST, STORIES или REELS!',
  })
  workType: WorkType;
}
