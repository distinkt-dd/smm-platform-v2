import { Transform } from 'class-transformer';
import { IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

/**
 * Тело создания поста. Текст обязателен: пустой пост сохранять нечего.
 * Пробелы по краям обрезаются до проверки длины, поэтому строка из одних
 * пробелов не проходит `MinLength`.
 *
 * Предел в 2000 символов совпадает с текстом сообщения диалога и заведомо
 * укладывается в ограничение `wall.post` площадки VK из контракта #45.
 *
 * `clientId` — `uuid` попытки: по нему повтор запроса возвращает уже
 * сохранённый пост вместо дубля.
 */
export class CreatePostDto {
  @IsUUID('all', { message: 'clientId должен быть UUID!' })
  clientId: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'Текст поста должен быть строкой!' })
  @MinLength(1, { message: 'Текст поста не должен быть пустым!' })
  @MaxLength(2000, { message: 'Текст поста не должен превышать 2000 символов!' })
  text: string;
}
