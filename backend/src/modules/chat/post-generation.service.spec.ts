import { parsePostGeneration } from './post-generation.service.js';

const photoId = 'c8142e6a-4a14-48d9-a839-4a287aac1bb6';

describe('parsePostGeneration', () => {
  it('проверяет уточнение и черновик', () => {
    expect(
      parsePostGeneration('{"kind":"clarification","text":" Какой тон? "}', []),
    ).toEqual({ kind: 'clarification', text: 'Какой тон?' });
    expect(
      parsePostGeneration('{"kind":"draft","text":"Текст поста"}', []),
    ).toEqual({ kind: 'draft', text: 'Текст поста', photos: [] });
  });

  it.each([
    { kind: 'draft', text: ' ' },
    { kind: 'draft', text: 'я'.repeat(2001) },
    {
      kind: 'draft',
      text: 'Пост',
      photos: [{ id: '18a452fd-d681-410b-96ee-f9bf8bfd08b3', role: 'Обложка' }],
    },
    {
      kind: 'draft',
      text: 'Пост',
      photos: [
        { id: photoId, role: 'Обложка' },
        { id: photoId, role: 'Деталь' },
      ],
    },
  ])('отклоняет ответ за пределами контракта', (result) => {
    expect(() =>
      parsePostGeneration(JSON.stringify(result), [photoId]),
    ).toThrow('неверном формате');
  });
});
