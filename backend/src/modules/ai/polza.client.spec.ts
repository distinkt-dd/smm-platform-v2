import { PolzaClient, type PolzaPart } from './polza.client.js';

const brief: PolzaPart = { type: 'text', text: 'Текст брифа' };
const photo: PolzaPart = {
  type: 'image_url',
  image_url: { url: 'data:image/png;base64,AAAA' },
};

describe('PolzaClient', () => {
  it.each([[brief], [brief, photo]].map((parts) => ({ parts })))(
    'отправляет текст и выбранные изображения',
    async ({ parts }) => {
      const transport = vi
        .fn<typeof fetch>()
        .mockResolvedValue(
          Response.json({
            choices: [{ message: { content: ' Ответ модели ' } }],
          }),
        );
      const client = new PolzaClient('test-key', 'test-model', transport);

      await expect(client.complete('Инструкция', parts)).resolves.toBe(
        'Ответ модели',
      );
      expect(transport).toHaveBeenCalledWith(
        'https://polza.ai/api/v1/chat/completions',
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: 'Bearer test-key',
          }),
          body: JSON.stringify({
            model: 'test-model',
            messages: [
              { role: 'system', content: 'Инструкция' },
              { role: 'user', content: parts },
            ],
            max_tokens: 4096,
          }),
        }),
      );
    },
  );

  it('сообщает об отсутствии ключа без вызова провайдера', async () => {
    const transport = vi.fn<typeof fetch>();
    await expect(
      new PolzaClient(undefined, 'model', transport).complete('', [brief]),
    ).rejects.toMatchObject({ status: 503 });
    expect(transport).not.toHaveBeenCalled();
  });

  it('ограничивает размер запроса до отправки', async () => {
    const transport = vi.fn<typeof fetch>();
    const client = new PolzaClient('test-key', 'model', transport);
    await expect(
      client.complete('x'.repeat(16 * 1024 * 1024), [brief]),
    ).rejects.toMatchObject({ status: 400 });
    expect(transport).not.toHaveBeenCalled();
  });

  it('ограничивает время ожидания', async () => {
    const transport = vi.fn<typeof fetch>().mockImplementation(
      (_, options) =>
        new Promise((_resolve, reject) => {
          options?.signal?.addEventListener('abort', () =>
            reject(new Error('aborted')),
          );
        }),
    );
    await expect(
      new PolzaClient('test-key', 'model', transport, 5).complete('', [brief]),
    ).rejects.toMatchObject({ status: 504 });
  });

  it.each([
    { response: () => new Response('private response', { status: 401 }) },
    { response: () => new Response('private response', { status: 429 }) },
    { response: () => new Response('private response', { status: 500 }) },
    {
      response: () =>
        Response.json({ choices: [{ message: { content: ' ' } }] }),
    },
    { response: () => new Response(null, { status: 200 }) },
  ])('обрабатывает отказ или пустой ответ', async ({ response }) => {
    const transport = vi.fn<typeof fetch>().mockResolvedValue(response());
    await expect(
      new PolzaClient('test-key', 'model', transport).complete('', [brief]),
    ).rejects.toMatchObject({
      status: 502,
      message: 'Polza AI не вернула текст. Повторите генерацию.',
    });
  });
});
