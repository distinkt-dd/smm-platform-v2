import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class UpdateMessageDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'Текст сообщения должен быть строкой!' })
  @IsNotEmpty({ message: 'Добавьте текст сообщения!' })
  @MaxLength(2000, {
    message: 'Текст сообщения не должен превышать 2000 символов!',
  })
  text: string;
}
