import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateMessageDto } from './create-message.dto.js';

/**
 * Что здесь проверяем.
 *
 * Правила тела сообщения без Nest и базы: `plainToInstance` применяет
 * `@Transform`, `validate` — остальные декораторы. Обрезка краёв должна
 * происходить до проверки длины, иначе сообщение из пробелов прошло бы.
 * Отсечение лишних полей — работа `ValidationPipe` и проверяется в e2e.
 */

/** Превращает обычный объект в экземпляр DTO (срабатывает `@Transform`). */
function toDto(payload: Record<string, unknown>): CreateMessageDto {
  return plainToInstance(CreateMessageDto, payload);
}

/** Прогоняет объект по правилам DTO и возвращает список ошибок. */
async function validatePayload(payload: Record<string, unknown>) {
  return validate(toDto(payload));
}

const CLIENT_ID = '0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d';

describe('CreateMessageDto', () => {
  it('принимает текст и uuid попытки', async () => {
    await expect(
      validatePayload({ text: 'Сделаем три сторис', clientId: CLIENT_ID }),
    ).resolves.toHaveLength(0);
  });

  it('обрезает пробелы по краям, сохраняя внутренние переносы строк', async () => {
    const dto = toDto({
      text: '  Сделаем\n три   сторис  ',
      clientId: CLIENT_ID,
    });

    expect(dto.text).toBe('Сделаем\n три   сторис');
    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it('отклоняет текст из одних пробелов как пустой', async () => {
    const errors = await validatePayload({
      text: '   \n  ',
      clientId: CLIENT_ID,
    });

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('text');
    expect(errors[0].constraints).toMatchObject({
      minLength: 'Текст сообщения не должен быть пустым!',
    });
  });

  it('отклоняет отсутствующий или нестроковый текст', async () => {
    for (const payload of [
      { clientId: CLIENT_ID },
      { text: 123, clientId: CLIENT_ID },
    ]) {
      const errors = await validatePayload(payload);

      expect(errors[0].property).toBe('text');
      expect(errors[0].constraints).toHaveProperty('isString');
    }
  });

  it('принимает 2000 символов и отклоняет 2001', async () => {
    await expect(
      validatePayload({ text: 'а'.repeat(2000), clientId: CLIENT_ID }),
    ).resolves.toHaveLength(0);

    const errors = await validatePayload({
      text: 'а'.repeat(2001),
      clientId: CLIENT_ID,
    });

    expect(errors[0].property).toBe('text');
    expect(errors[0].constraints).toMatchObject({
      maxLength: 'Текст сообщения не должен превышать 2000 символов!',
    });
  });

  it('отклоняет отсутствующий или невалидный clientId', async () => {
    for (const clientId of [undefined, 'not-a-uuid', 42]) {
      const errors = await validatePayload({ text: 'Текст', clientId });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('clientId');
      expect(errors[0].constraints).toMatchObject({
        isUuid: 'clientId должен быть UUID!',
      });
    }
  });
});
