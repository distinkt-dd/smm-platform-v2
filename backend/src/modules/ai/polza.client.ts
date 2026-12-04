import {
  BadGatewayException,
  BadRequestException,
  GatewayTimeoutException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { z } from 'zod';

export const POLZA_REQUEST_BYTES = 16 * 1024 * 1024;
export const POLZA_TIMEOUT_MS = 45_000;

export type PolzaPart =
  | { type: 'text'; text: string }
  | { type: 'image_url'; image_url: { url: string } };

const completion = z.object({
  choices: z
    .array(
      z.object({
        message: z.object({ content: z.string().trim().min(1) }),
      }),
    )
    .min(1),
});

export class PolzaClient {
  constructor(
    private readonly apiKey: string | undefined,
    private readonly model: string,
    private readonly transport = globalThis.fetch,
    private readonly timeoutMs = POLZA_TIMEOUT_MS,
  ) {}

  async complete(system: string, parts: PolzaPart[]): Promise<string> {
    if (!this.apiKey) {
      throw new ServiceUnavailableException(
        'Генерация не настроена: отсутствует ключ Polza AI.',
      );
    }

    const body = JSON.stringify({
      model: this.model,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: parts },
      ],
      max_tokens: 4096,
    });
    if (Buffer.byteLength(body) > POLZA_REQUEST_BYTES) {
      throw new BadRequestException(
        'Запрос слишком большой. Выберите меньше фото.',
      );
    }

    const signal = AbortSignal.timeout(this.timeoutMs);
    try {
      const response = await this.transport(
        'https://polza.ai/api/v1/chat/completions',
        {
          method: 'POST',
          redirect: 'error',
          signal,
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
          },
          body,
        },
      );
      if (!response.ok) {
        await response.body?.cancel();
        throw new Error('Provider request failed');
      }
      const result = await readProviderResponse(response);
      const parsed = completion.parse(JSON.parse(result));
      return parsed.choices[0].message.content;
    } catch {
      if (signal.aborted) {
        throw new GatewayTimeoutException(
          'Polza AI не ответила вовремя. Повторите генерацию.',
        );
      }
      throw new BadGatewayException(
        'Polza AI не вернула текст. Повторите генерацию.',
      );
    }
  }
  async transcribe(audio: Blob, fileName: string): Promise<string> {
    if (!this.apiKey) {
      throw new ServiceUnavailableException(
        'Диктовка не настроена: отсутствует ключ Polza AI.',
      );
    }

    const body = new FormData();
    body.set('file', audio, fileName);
    body.set('model', 'openai/whisper-large-v3-turbo');
    const signal = AbortSignal.timeout(this.timeoutMs);
    let text: string;
    try {
      const response = await this.transport(
        'https://polza.ai/api/v1/audio/transcriptions',
        {
          method: 'POST',
          redirect: 'error',
          signal,
          headers: { Authorization: 'Bearer ' + this.apiKey },
          body,
        },
      );
      if (!response.ok) {
        await response.body?.cancel();
        throw new Error('Provider request failed');
      }
      const result = await readProviderResponse(response);
      text = z
        .object({ text: z.string().trim() })
        .parse(JSON.parse(result)).text;
    } catch {
      if (signal.aborted) {
        throw new GatewayTimeoutException(
          'Распознавание заняло слишком много времени. Повторите запись.',
        );
      }
      throw new BadGatewayException(
        'Не удалось расшифровать запись. Попробуйте ещё раз.',
      );
    }
    if (!text) {
      throw new BadRequestException(
        'Речь не распознана. Запишите голос ещё раз.',
      );
    }
    return text;
  }
}

async function readProviderResponse(response: Response): Promise<string> {
  const reader = response.body?.getReader();
  if (!reader) throw new Error('Empty response');
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return Buffer.concat(chunks).toString('utf8');
      size += value.byteLength;
      if (size > 256 * 1024) throw new Error('Response too large');
      chunks.push(value);
    }
  } finally {
    await reader.cancel();
  }
}
