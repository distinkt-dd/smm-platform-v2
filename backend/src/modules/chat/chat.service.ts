import { Injectable, NotFoundException } from '@nestjs/common';
import { ChatRepository } from './repositories/chat.repository.js';
import {
  ChatMessage,
  CreateDialogInput,
  CreateDialogResult,
  CreateMessageInput,
  CreateMessageResult,
  DialogSummary,
} from './types/chat.js';

/** Длина заголовка диалога, который берётся из первого сообщения. */
const TITLE_MAX_LENGTH = 60;

@Injectable()
export class ChatService {
  constructor(private readonly chatRepository: ChatRepository) {}

  /**
   * Начинает диалог с первого сообщения. Заголовок собирается из текста:
   * пробелы схлопываются, лишние символы отбрасываются по границе символа,
   * поэтому эмодзи из двух кодовых единиц не разрезается.
   */
  async createDialog(
    userId: string,
    input: CreateDialogInput,
  ): Promise<CreateDialogResult> {
    const text = input.text.trim();

    return await this.chatRepository.createDialogWithMessage(
      userId,
      this.makeTitle(text),
      text,
      input.clientId,
    );
  }

  async listDialogs(userId: string): Promise<DialogSummary[]> {
    return await this.chatRepository.findDialogsByUserId(userId);
  }

  async listMessages(
    userId: string,
    dialogId: string,
  ): Promise<ChatMessage[]> {
    const messages = await this.chatRepository.findMessagesByUserId(
      userId,
      dialogId,
    );

    if (!messages) {
      throw new NotFoundException('Диалог не найден!');
    }

    return messages;
  }

  async addMessage(
    userId: string,
    dialogId: string,
    input: CreateMessageInput,
  ): Promise<CreateMessageResult> {
    const text = input.text.trim();

    const result = await this.chatRepository.addMessageByUserId(
      userId,
      dialogId,
      text,
      input.clientId,
    );

    if (!result) {
      throw new NotFoundException('Диалог не найден!');
    }

    return result;
  }

  private makeTitle(text: string): string {
    const collapsed = text.replace(/\s+/g, ' ');

    return Array.from(collapsed).slice(0, TITLE_MAX_LENGTH).join('');
  }
}
