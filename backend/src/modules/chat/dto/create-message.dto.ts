import { Transform } from 'class-transformer';
import { IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

/**
 * Тело и создания диалога, и следующего сообщения: контракт у них одинаковый.
 *
 * `text` обрезается по краям до проверки длины, поэтому сообщение из одних
 * пробелов отклоняется как пустое, а внутренние переносы строк сохраняются.
 * `clientId` — `uuid` попытки: по нему повтор запроса возвращает уже
 * сохранённую запись вместо дубля.
 */
export class CreateMessageDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'Текст сообщения должен быть строкой!' })
  @MinLength(1, { message: 'Текст сообщения не должен быть пустым!' })
  @MaxLength(2000, { message: 'Текст сообщения не должен превышать 2000 символов!' })
  text: string;

  @IsUUID('all', { message: 'clientId должен быть UUID!' })
  clientId: string;
}
