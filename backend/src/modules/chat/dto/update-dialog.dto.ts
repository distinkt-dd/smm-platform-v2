import {
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { WorkType } from '../../../generated/prisma/enums.js';

/**
 * Изменение диалога. Необязательное описание очищается пустой строкой или
 * `null`, отсутствующее поле оставляет прежнее значение. `title` и `workType`
 * обязательные колонки, поэтому `null` в них — обычная ошибка валидации `400`,
 * а не ошибка базы.
 */
export class UpdateDialogDto {
  @ValidateIf((_, value) => value !== undefined)
  @IsString({ message: 'Название диалога должно быть строкой!' })
  @MinLength(3, { message: 'Название диалога не должно быть меньше 3 символов!' })
  @MaxLength(60, { message: 'Название диалога не должно превышать 60 символов!' })
  title?: string;

  @IsOptional()
  @IsString({ message: 'Описание диалога должно быть строкой!' })
  @MaxLength(500, { message: 'Описание диалога не должно превышать 500 символов!' })
  description?: string | null;

  @ValidateIf((_, value) => value !== undefined)
  @IsEnum(WorkType, {
    message: 'Тип работы должен быть POST, STORIES или REELS!',
  })
  workType?: WorkType;
}
