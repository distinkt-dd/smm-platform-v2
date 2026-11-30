import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { UpdateDialogDto } from './update-dialog.dto.js';

/**
 * Правила изменения диалога: все поля необязательны, пустое тело отклоняет
 * сервис (`400`), `null` очищает только описание. Пустой объект здесь
 * проходит проверку намеренно: так проверяется «хотя бы одно поле».
 */

function toDto(payload: Record<string, unknown>): UpdateDialogDto {
  return plainToInstance(UpdateDialogDto, payload);
}

async function validatePayload(payload: Record<string, unknown>) {
  return validate(toDto(payload));
}

describe('UpdateDialogDto', () => {
  it('принимает частичное изменение', async () => {
    await expect(
      validatePayload({ title: 'Новое название' }),
    ).resolves.toHaveLength(0);
    await expect(validatePayload({ workType: 'REELS' })).resolves.toHaveLength(
      0,
    );
  });

  it('принимает пустое тело: решение о нём принимает сервис', async () => {
    await expect(validatePayload({})).resolves.toHaveLength(0);
  });

  it('разрешает очистить описание пустой строкой и null', async () => {
    for (const description of ['', null]) {
      await expect(validatePayload({ description })).resolves.toHaveLength(0);
    }
  });

  it('не пропускает null в обязательные поля', async () => {
    const titleErrors = await validatePayload({ title: null });
    expect(titleErrors[0].property).toBe('title');

    const workTypeErrors = await validatePayload({ workType: null });
    expect(workTypeErrors[0].property).toBe('workType');
  });

  it('проверяет длину названия', async () => {
    for (const title of ['аб', 'б'.repeat(61)]) {
      const errors = await validatePayload({ title });

      expect(errors[0].property).toBe('title');
    }
  });

  it('отклоняет неизвестный тип работы', async () => {
    const errors = await validatePayload({ workType: 'VIDEO' });

    expect(errors[0].constraints).toMatchObject({
      isEnum: 'Тип работы должен быть POST, STORIES или REELS!',
    });
  });
});
