import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateDialogDto } from './create-dialog.dto.js';

/**
 * Правила создания диалога без Nest и базы: название 3–60 после `trim`,
 * необязательное описание до 500 и тип работы из перечисления.
 */

function toDto(payload: Record<string, unknown>): CreateDialogDto {
  return plainToInstance(CreateDialogDto, payload);
}

async function validatePayload(payload: Record<string, unknown>) {
  return validate(toDto(payload));
}

const VALID = { title: 'Сторис про уход', workType: 'STORIES' };

describe('CreateDialogDto', () => {
  it('принимает название, описание и тип работы', async () => {
    await expect(
      validatePayload({ ...VALID, description: 'Мягкий тон' }),
    ).resolves.toHaveLength(0);
  });

  it('принимает диалог без описания', async () => {
    await expect(validatePayload(VALID)).resolves.toHaveLength(0);
  });

  it('обрезает пробелы в названии и описании', () => {
    const dto = toDto({
      title: '  Сторис про уход  ',
      description: '  Мягкий тон  ',
      workType: 'REELS',
    });

    expect(dto.title).toBe('Сторис про уход');
    expect(dto.description).toBe('Мягкий тон');
  });

  it('требует название от 3 до 60 символов', async () => {
    for (const title of ['аб', 'б'.repeat(61), undefined]) {
      const errors = await validatePayload({ ...VALID, title });

      expect(errors.some((error) => error.property === 'title')).toBe(true);
    }
  });

  it('отклоняет описание длиннее 500 символов', async () => {
    const errors = await validatePayload({
      ...VALID,
      description: 'а'.repeat(501),
    });

    expect(errors[0].property).toBe('description');
    expect(errors[0].constraints).toMatchObject({
      maxLength: 'Описание диалога не должно превышать 500 символов!',
    });
  });

  it('требует тип работы из перечисления', async () => {
    for (const workType of [undefined, 'VIDEO']) {
      const errors = await validatePayload({ title: VALID.title, workType });

      expect(errors[0].property).toBe('workType');
      expect(errors[0].constraints).toMatchObject({
        isEnum: 'Тип работы должен быть POST, STORIES или REELS!',
      });
    }
  });

  it('принимает все три типа работы', async () => {
    for (const workType of ['POST', 'STORIES', 'REELS']) {
      await expect(
        validatePayload({ title: VALID.title, workType }),
      ).resolves.toHaveLength(0);
    }
  });
});
