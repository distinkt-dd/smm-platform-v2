import { Transform } from 'class-transformer';
import {
  IsString,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';

/**
 * Изменение поста. Пока правится только текст; отсутствующее поле оставляет
 * прежнее значение, а `null` в обязательной колонке — обычная ошибка
 * валидации `400`, а не ошибка базы.
 */
export class UpdatePostDto {
  @ValidateIf((_, value) => value !== undefined)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'Текст поста должен быть строкой!' })
  @MinLength(1, { message: 'Текст поста не должен быть пустым!' })
  @MaxLength(2000, { message: 'Текст поста не должен превышать 2000 символов!' })
  text?: string;
}
