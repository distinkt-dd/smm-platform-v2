# Graph Report - smm-platform-v2  (2026-12-05)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 1759 nodes · 4312 edges · 97 communities (73 shown, 24 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 117 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `a415648b`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Community 0
- Community 1
- Community 2
- Community 3
- Community 4
- Community 5
- Community 6
- Community 7
- Community 8
- Community 9
- Community 10
- Community 11
- Community 12
- Community 13
- Community 14
- Community 15
- Community 16
- Community 17
- Community 18
- Community 19
- Community 20
- Community 21
- Community 22
- Community 23
- Community 24
- Community 25
- Community 26
- Community 27
- Community 28
- Community 29
- Community 30
- Community 31
- Community 32
- Community 33
- Community 34
- Community 35
- Community 36
- Community 37
- Community 38
- Community 39
- Community 40
- Community 41
- Community 42
- Community 43
- Community 44
- Community 45
- Community 46
- Community 47
- Community 48
- Community 49
- Community 50
- Community 51
- Community 52
- Community 53
- Community 54
- Community 55
- Community 56
- Community 57
- Community 58
- Community 59
- Community 60
- Community 61
- Community 62
- Community 63
- Community 64
- Community 65
- Community 66
- Community 67
- Community 68
- Community 69
- Community 70
- Community 71
- Community 72
- Community 73
- Community 74
- Community 75
- Community 76
- Community 77
- Community 78
- Community 79
- Community 80
- Community 81

## God Nodes (most connected - your core abstractions)
1. `@nestjs/common` - 78 edges
2. `TUserPublic` - 47 edges
3. `apiRequest()` - 46 edges
4. `PrismaService` - 45 edges
5. `Button()` - 38 edges
6. `requireResponse()` - 35 edges
7. `react` - 31 edges
8. `@nestjs/testing` - 29 edges
9. `EnvConfig` - 28 edges
10. `ProfilePage()` - 28 edges

## Surprising Connections (you probably didn't know these)
- `renderForm()` --calls--> `ProfileForm()`  [EXTRACTED]
  frontend/tests/profile-form.test.tsx → frontend/src/widgets/profile/ProfileForm.tsx
- `save()` --calls--> `createPostDraft()`  [EXTRACTED]
  frontend/src/widgets/chat/GeneratedDraft.tsx → frontend/src/entities/post/api/create-draft.ts
- `createStore()` --calls--> `createAppStore()`  [EXTRACTED]
  frontend/tests/chat-store.test.ts → frontend/src/app/store/index.ts
- `eslint@^10.14.0` --declares--> `eslint`  [EXTRACTED]
  frontend/package.json → backend/package.json
- `@eslint/js@^10.0.1` --declares--> `@eslint/js`  [EXTRACTED]
  frontend/package.json → backend/package.json

## Import Cycles
- None detected.

## Communities (97 total, 24 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.05
Nodes (10): ScheduledPublicationController, ScheduledPublicationService, TelegramController, Member, TelegramChat, TelegramProvider, TelegramRejected, TelegramUpdate (+2 more)

### Community 1 - "Community 1"
Cohesion: 0.05
Nodes (55): author, description, devDependencies, mailparser@^3.14.1, @nestjs/cli@^12.0.0, @nestjs/schematics@^12.0.0, @nestjs/testing@^12.0.1, oxlint-tsgolint@^7.0.2001 (+47 more)

### Community 2 - "Community 2"
Cohesion: 0.09
Nodes (8): SocialController, vkUser(), invalid(), SocialService, VkRequestUser, VkCredentials, VkFailure, VkProvider

### Community 3 - "Community 3"
Cohesion: 0.09
Nodes (12): ConfirmedFact, CreateFactDto, UpdateFactDto, FactsController, CREATE_DTO, FACT, request, FactsService (+4 more)

### Community 4 - "Community 4"
Cohesion: 0.05
Nodes (50): eslint@^10.14.0, @eslint/js@^10.0.1, globals@^17.13.0, oxlint@^1.58.0, typescript@^6.0.2, eslint, @eslint/js, globals (+42 more)

### Community 5 - "Community 5"
Cohesion: 0.05
Nodes (18): completion, POLZA_REQUEST_BYTES, POLZA_TIMEOUT_MS, PolzaClient, PolzaPart, readProviderResponse(), brief, photo (+10 more)

### Community 6 - "Community 6"
Cohesion: 0.08
Nodes (13): class-transformer@^0.5.1, ProfileDto, toDto(), VALID, validatePayload(), FactsModule, ProfileController, ProfileModule (+5 more)

### Community 7 - "Community 7"
Cohesion: 0.07
Nodes (22): @testing-library/react@^16.3.3, App(), AuthLayout(), NotFoundPage(), ProfilePage(), Props, ProtectedRoute(), dialog (+14 more)

### Community 8 - "Community 8"
Cohesion: 0.07
Nodes (24): AppDispatch, createAppStore(), RootState, sessionMiddleware(), store, credentials, user, fact (+16 more)

### Community 9 - "Community 9"
Cohesion: 0.05
Nodes (41): VITE_API_URL, build, depends_on, environment, ports, volumes, args, context (+33 more)

### Community 10 - "Community 10"
Cohesion: 0.11
Nodes (11): Service, CreateServiceDto, UpdateServiceDto, SERVICE_PUBLIC_SELECT, ServiceRepository, CREATE_DTO, request, SERVICE (+3 more)

### Community 11 - "Community 11"
Cohesion: 0.11
Nodes (24): captureVkCallback(), getVkConnection(), startVkConnection(), takeVkCallback(), updateVkConnection(), VkCallback, VkConnectionStatus, ChatPage() (+16 more)

### Community 12 - "Community 12"
Cohesion: 0.13
Nodes (31): CreateFactRequest, deleteFact(), UpdateFactRequest, getProfile(), saveProfile(), toProfileFieldErrors(), profileSchema, ConfirmedFact (+23 more)

### Community 13 - "Community 13"
Cohesion: 0.08
Nodes (31): "users", users_email_key, "confirmed_facts", "master_profiles", master_profiles_user_id_key, "services", "dialogs", dialogs_user_id_client_id_key (+23 more)

### Community 14 - "Community 14"
Cohesion: 0.15
Nodes (27): ProfileRequestError, useAppDispatch, useAppSelector, Input(), InputProps, Textarea(), EditServiceForm(), Drafts (+19 more)

### Community 15 - "Community 15"
Cohesion: 0.05
Nodes (38): dependencies, argon2@^0.45.1, class-validator@^0.15.1, cookie-parser@^1.4.7, multer@^2.5.0, @nestjs/common@^12.0.1, @nestjs/config@^12.1.1, @nestjs/core@^12.0.1 (+30 more)

### Community 16 - "Community 16"
Cohesion: 0.11
Nodes (31): cancelScheduledTelegram(), Chat, getTelegram(), listScheduledTelegram(), post(), Publication, publishTelegram(), ScheduledPublication (+23 more)

### Community 17 - "Community 17"
Cohesion: 0.15
Nodes (27): login(), logout(), me(), register(), credentialsSchema, AuthCredentials, AuthUser, LoginRequest (+19 more)

### Community 18 - "Community 18"
Cohesion: 0.12
Nodes (12): TUserForRelation, TUserPrivate, AuthRepository, CREATED_ROW, RELATION_USER, JwtStrategy, readCookie(), HealthStatus (+4 more)

### Community 19 - "Community 19"
Cohesion: 0.14
Nodes (12): TUserPublic, CREATED_USER, REGISTRATION, JwtAuthGuard, ATTACHMENT_ID_PIPE, audioExtensions, AuthenticatedRequest, calendarFields (+4 more)

### Community 20 - "Community 20"
Cohesion: 0.13
Nodes (21): attachmentPathById(), dialogFormMessages, dialogSchema, ATTACHMENT_LIMITS, chatMessages, isPhotoFile(), messageSchema, PHOTO_MIME_TYPES (+13 more)

### Community 21 - "Community 21"
Cohesion: 0.11
Nodes (9): TUserResponse, CREATED_USER, REGISTRATION, LoginUserDto, TokenController, TokenService, TokenPayload, argon2 (+1 more)

### Community 22 - "Community 22"
Cohesion: 0.12
Nodes (16): embedded-postgres@^18.6.0-beta.19, supertest@^7.0.0, AppModule, VkGrant, BACKEND_ROOT, cookieToken(), DATABASE_DIR, registerAndLogin() (+8 more)

### Community 23 - "Community 23"
Cohesion: 0.07
Nodes (25): compilerOptions, rootDir, exclude, extends, include, compilerOptions, allowSyntheticDefaultImports, declaration (+17 more)

### Community 24 - "Community 24"
Cohesion: 0.10
Nodes (10): EnvModule, Env, envSchema, validEnv, AuthModule, ChatModule, HealthModule, PostsModule (+2 more)

### Community 25 - "Community 25"
Cohesion: 0.13
Nodes (3): ChatController, toUpload(), normalizeDescription()

### Community 26 - "Community 26"
Cohesion: 0.15
Nodes (12): ATTACHMENT_PUBLIC_SELECT, ChatRepository, DIALOG_PUBLIC_SELECT, MESSAGE_PUBLIC_SELECT, AttachmentSummary, CreateDialogInput, CreateMessageResult, DialogSummary (+4 more)

### Community 27 - "Community 27"
Cohesion: 0.16
Nodes (21): createDialog(), deleteDialog(), listDialogs(), sendMessage(), toDialogBody(), updateDialog(), chatReducer, chatSlice (+13 more)

### Community 28 - "Community 28"
Cohesion: 0.11
Nodes (3): contentDisposition(), AttachmentDownload, StorageService

### Community 29 - "Community 29"
Cohesion: 0.16
Nodes (14): createFact(), throwFactError(), updateFact(), factMessages, factSchema, fieldByMessage, fieldByNormalizedMessage, normalize() (+6 more)

### Community 30 - "Community 30"
Cohesion: 0.16
Nodes (15): GenerationReply, createPostDraft(), SavedPost, advanceSessionVersion(), ApiHttpError, ApiNetworkError, apiRequest(), ApiRequestOptions (+7 more)

### Community 31 - "Community 31"
Cohesion: 0.19
Nodes (8): LoginForm(), LoginPage(), RegisterForm(), RegisterPage(), FormContainer(), FormContainerProps, AuthForm(), Field

### Community 32 - "Community 32"
Cohesion: 0.18
Nodes (15): attachmentUrl(), updateMessage(), ChatFeed(), ChatFeedProps, formatTime(), timeFormatter, ChatIconButton(), icons (+7 more)

### Community 33 - "Community 33"
Cohesion: 0.10
Nodes (19): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+11 more)

### Community 35 - "Community 35"
Cohesion: 0.13
Nodes (6): DIALOG_ID_PIPE, MESSAGE_FILES_INTERCEPTOR, CreateMessageDto, toDto(), validatePayload(), UpdateMessageDto

### Community 36 - "Community 36"
Cohesion: 0.14
Nodes (3): HealthController, PrismaService, createPrisma()

### Community 37 - "Community 37"
Cohesion: 0.24
Nodes (9): ATTACHMENT_LIMITS, attachmentKindOf(), classifyAttachment(), normalizeFileName(), PHOTO_MIME_TYPES, safeExtension(), storageKeyFor(), PreparedAttachment (+1 more)

### Community 39 - "Community 39"
Cohesion: 0.15
Nodes (5): AttachmentsController, AttachmentsService, ChatService, StorageModule, createServices()

### Community 40 - "Community 40"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 41 - "Community 41"
Cohesion: 0.17
Nodes (11): APPROVED, DRAFT, NOW, POST_PUBLIC_SELECT, APPROVED, DRAFT, NOW, POST_SELECT (+3 more)

### Community 42 - "Community 42"
Cohesion: 0.22
Nodes (5): POST_ID_PIPE, DRAFT, NOW, request, PostsService

### Community 45 - "Community 45"
Cohesion: 0.16
Nodes (4): RangeDto, ScheduleDto, ChatDto, PublishDto

### Community 46 - "Community 46"
Cohesion: 0.30
Nodes (10): createService(), CreateServiceRequest, deleteService(), fieldsByMessage, throwServiceError(), updateService(), UpdateServiceRequest, serviceMessages (+2 more)

### Community 47 - "Community 47"
Cohesion: 0.15
Nodes (13): scripts, build, format, lint, start, start:debug, start:dev, start:prod (+5 more)

### Community 48 - "Community 48"
Cohesion: 0.17
Nodes (7): CREATE_DIALOG_DTO, DIALOG, MESSAGE, NOW, request, toChatMessage(), ChatMessage

### Community 49 - "Community 49"
Cohesion: 0.18
Nodes (4): CreateDialogDto, toDto(), VALID, validatePayload()

### Community 50 - "Community 50"
Cohesion: 0.15
Nodes (7): Result, BACKEND_ROOT, DATABASE_DIR, DIALOG_BODY, listFiles(), PNG, UPLOAD_DIR

### Community 51 - "Community 51"
Cohesion: 0.17
Nodes (8): BACKEND_ROOT, cookieToken(), DATABASE_DIR, DIALOG_BODY, PDF, PNG, registerAndLogin(), UPLOAD_DIR

### Community 52 - "Community 52"
Cohesion: 0.26
Nodes (5): MainLayout(), Logo(), Header(), items, Navigation()

### Community 54 - "Community 54"
Cohesion: 0.27
Nodes (10): createClientId(), listMessages(), GenerationRequest, requestPostGeneration(), ChatMessage, dialogMessages(), dialogPath(), PostGenerationForm() (+2 more)

### Community 56 - "Community 56"
Cohesion: 0.24
Nodes (4): RegistrationUserDto, toDto(), validatePayload(), class-validator

### Community 57 - "Community 57"
Cohesion: 0.22
Nodes (3): toDto(), validatePayload(), UpdateDialogDto

### Community 58 - "Community 58"
Cohesion: 0.27
Nodes (9): transcribeAudio(), AttachmentChip(), ChatComposer(), ChatComposerProps, SendMessagePayload, Recording, recordingTypes, releaseMicrophone() (+1 more)

### Community 59 - "Community 59"
Cohesion: 0.27
Nodes (4): corsOptions, isAllowedOrigin(), localOrigins, CsrfGuard

### Community 60 - "Community 60"
Cohesion: 0.22
Nodes (4): CreatePostDto, toDto(), VALID, validatePayload()

### Community 61 - "Community 61"
Cohesion: 0.22
Nodes (6): BACKEND_ROOT, cookieToken(), DATABASE_DIR, POST_BODY, registerAndLogin(), UPLOAD_DIR

### Community 62 - "Community 62"
Cohesion: 0.20
Nodes (10): dependencies, react@^19.3.1, react-dom@^19.3.1, react-redux@^9.3.1, react-router@^8.5.1, @reduxjs/toolkit@^2.14.0, validator@^13.15.35, zod@^4.6.7 (+2 more)

### Community 63 - "Community 63"
Cohesion: 0.40
Nodes (7): DialogList(), DialogListProps, dateTimeFormatter, formatDateTime(), formatSize(), WORK_TYPE_LABELS, WORK_TYPE_OPTIONS

### Community 64 - "Community 64"
Cohesion: 0.22
Nodes (8): DIALOG, DOCUMENT, NOW, PHOTO, PREPARED_DOCUMENT, PREPARED_PHOTO, STORED_MESSAGE, stream

### Community 65 - "Community 65"
Cohesion: 0.22
Nodes (7): DIALOG, DIALOG_SELECT, MESSAGE, MESSAGE_ORDER, MESSAGE_SELECT, NOW, PREPARED

### Community 66 - "Community 66"
Cohesion: 0.25
Nodes (3): toDto(), validatePayload(), UpdatePostDto

### Community 67 - "Community 67"
Cohesion: 0.31
Nodes (7): BACKEND_ROOT, bearer(), createProfileFor(), DATABASE_DIR, PROFILE_DATA, registerAndLogin(), userWithProfile()

### Community 68 - "Community 68"
Cohesion: 0.22
Nodes (6): createStore(), dialog, dialogValues, first, second, secondDialog

### Community 69 - "Community 69"
Cohesion: 0.25
Nodes (7): collection, compilerOptions, assets, deleteOutDir, watchAssets, $schema, sourceRoot

### Community 70 - "Community 70"
Cohesion: 0.29
Nodes (6): env, node, rules, typescript/no-explicit-any, typescript/no-floating-promises, $schema

### Community 71 - "Community 71"
Cohesion: 0.29
Nodes (6): AUTH_LOGIN, AUTH_LOGOUT, AUTH_ME, AUTH_REGISTER, DIALOGS, PROFILE

### Community 72 - "Community 72"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 73 - "Community 73"
Cohesion: 0.33
Nodes (4): @tailwindcss/vite@^4.3.0, @vitejs/plugin-react@^6.1.2, @tailwindcss/vite, @vitejs/plugin-react

### Community 74 - "Community 74"
Cohesion: 0.40
Nodes (4): dotenv@^18.0.9, prisma@^7.10.1, dotenv, prisma

### Community 76 - "Community 76"
Cohesion: 0.40
Nodes (5): scripts, build, dev, lint, preview

### Community 77 - "Community 77"
Cohesion: 0.67
Nodes (3): eslint-config-prettier@^10.1.8, eslint-config-prettier, eslint-config-prettier@^10.1.8

### Community 78 - "Community 78"
Cohesion: 0.67
Nodes (3): @types/node@^24.0.0, @types/node, @types/node@^24.19.2

### Community 79 - "Community 79"
Cohesion: 0.67
Nodes (3): typescript-eslint@^8.72.1, typescript-eslint, typescript-eslint@^8.72.1

## Knowledge Gaps
- **1 isolated node(s):** `RFC-5987`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 622 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **24 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@nestjs/common` connect `Community 18` to `Community 0`, `Community 1`, `Community 2`, `Community 3`, `Community 5`, `Community 6`, `Community 10`, `Community 15`, `Community 19`, `Community 21`, `Community 22`, `Community 24`, `Community 26`, `Community 35`, `Community 37`, `Community 39`, `Community 41`, `Community 42`, `Community 48`, `Community 50`, `Community 51`, `Community 53`, `Community 59`, `Community 61`, `Community 64`, `Community 67`?**
  _High betweenness centrality (0.252) - this node is a cross-community bridge._
- **What connects `RFC-5987` to the rest of the system?**
  _1 weakly-connected nodes found - possible missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.05201266395296246 - nodes in this community are weakly interconnected._
- **Why does `TUserPublic` connect `Community 19` to `Community 34`, `Community 35`, `Community 3`, `Community 5`, `Community 38`, `Community 6`, `Community 42`, `Community 10`, `Community 44`, `Community 48`, `Community 18`, `Community 21`, `Community 25`, `Community 28`?**
  _High betweenness centrality (0.076) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.04935064935064935 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Community 11` to `Community 32`, `Community 4`, `Community 7`, `Community 14`, `Community 16`, `Community 20`, `Community 52`, `Community 54`, `Community 58`, `Community 62`, `Community 31`?**
  _High betweenness centrality (0.071) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.09071117561683599 - nodes in this community are weakly interconnected._