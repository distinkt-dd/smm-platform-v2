import type { PostStatus } from '../../../generated/prisma/enums.js';

/**
 * Поля поста, которые видит клиент. `userId` и `clientId` — внутренние:
 * владелец проверяется в `where` репозитория, а `clientId` нужен только для
 * повтора создания и наружу не отдаётся.
 */
export type PostSummary = {
  id: string;
  text: string;
  status: PostStatus;
  createdAt: Date;
  updatedAt: Date;
};

/** Данные создания поста: `clientId` делает повтор безопасным. */
export type CreatePostInput = {
  clientId: string;
  text: string;
};

/** Изменяемые поля поста; отсутствующее поле остаётся прежним. */
export type UpdatePostInput = {
  text?: string;
};

/** Результат создания: `replayed` — пост с этим `clientId` уже сохранён. */
export type CreatePostResult = {
  post: PostSummary;
  replayed: boolean;
};
