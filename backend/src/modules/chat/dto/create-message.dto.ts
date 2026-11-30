import { Transform } from 'class-transformer';
import { IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

/**
 * Тело сообщения вместе с вложениями приходит как `multipart/form-data`,
 * поэтому поля — строки. Текст необязателен: сообщение может состоять только
 * из файлов, а пустое сообщение без вложений отклоняет сервис.
 *
 * `clientId` — `uuid` попытки: по нему повтор запроса возвращает уже
 * сохранённое сообщение вместо дубля.
 */
export class CreateMessageDto {
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'Текст сообщения должен быть строкой!' })
  @MaxLength(2000, { message: 'Текст сообщения не должен превышать 2000 символов!' })
  text?: string;

  @IsUUID('all', { message: 'clientId должен быть UUID!' })
  clientId: string;
}
