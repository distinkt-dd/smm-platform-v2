import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { UpdatePostDto } from './update-post.dto.js';

/**
 * Правила изменения поста: поле необязательно, пустое тело отклоняет сервис
 * (`400`), `null` в обязательной колонке — ошибка валидации. Пустой объект
 * здесь проходит проверку намеренно: так проверяется «хотя бы одно поле».
 */

function toDto(payload: Record<string, unknown>): UpdatePostDto {
  return plainToInstance(UpdatePostDto, payload);
}

async function validatePayload(payload: Record<string, unknown>) {
  return validate(toDto(payload));
}

describe('UpdatePostDto', () => {
  it('принимает частичное изменение и обрезает пробелы', async () => {
    const dto = toDto({ text: '  Новый текст  ' });

    expect(dto.text).toBe('Новый текст');
    await expect(validatePayload({ text: 'Новый текст' })).resolves.toHaveLength(
      0,
    );
  });

  it('принимает пустое тело: решение о нём принимает сервис', async () => {
    await expect(validatePayload({})).resolves.toHaveLength(0);
  });

  it('не пропускает `null` в обязательное поле', async () => {
    const errors = await validatePayload({ text: null });

    expect(errors[0].property).toBe('text');
  });

  it('проверяет длину текста', async () => {
    for (const text of ['', '   ', 'а'.repeat(2001)]) {
      const errors = await validatePayload({ text });

      expect(errors[0].property).toBe('text');
    }
  });
});
