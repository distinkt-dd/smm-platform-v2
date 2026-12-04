import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreatePostDto } from './create-post.dto.js';

/**
 * Правила создания поста без Nest и базы: текст 1–2000 после `trim` и
 * `clientId` в виде UUID для безопасного повтора.
 */

function toDto(payload: Record<string, unknown>): CreatePostDto {
  return plainToInstance(CreatePostDto, payload);
}

async function validatePayload(payload: Record<string, unknown>) {
  return validate(toDto(payload));
}

const CLIENT_ID = '0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d';
const VALID = { clientId: CLIENT_ID, text: 'Текст поста' };

describe('CreatePostDto', () => {
  it('принимает текст и `clientId`', async () => {
    await expect(validatePayload(VALID)).resolves.toHaveLength(0);
  });

  it('обрезает пробелы по краям текста', () => {
    const dto = toDto({ ...VALID, text: '  Текст поста  ' });

    expect(dto.text).toBe('Текст поста');
  });

  it('не пропускает пустой текст и строку из пробелов', async () => {
    for (const text of ['', '   ', undefined]) {
      const errors = await validatePayload({ ...VALID, text });

      expect(errors.some((error) => error.property === 'text')).toBe(true);
    }
  });

  it('отклоняет текст длиннее 2000 символов', async () => {
    const errors = await validatePayload({ ...VALID, text: 'а'.repeat(2001) });

    expect(errors[0].property).toBe('text');
    expect(errors[0].constraints).toMatchObject({
      maxLength: 'Текст поста не должен превышать 2000 символов!',
    });
  });

  it('принимает текст ровно в 2000 символов', async () => {
    await expect(
      validatePayload({ ...VALID, text: 'а'.repeat(2000) }),
    ).resolves.toHaveLength(0);
  });

  it('требует `clientId` в виде UUID', async () => {
    for (const clientId of [undefined, 'не-uuid']) {
      const errors = await validatePayload({ ...VALID, clientId });

      expect(errors.some((error) => error.property === 'clientId')).toBe(true);
    }
  });
});
