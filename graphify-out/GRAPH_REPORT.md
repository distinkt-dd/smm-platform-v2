# Graph Report - smm-telegram-integration  (2026-12-04)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 1756 nodes · 4132 edges · 98 communities (76 shown, 22 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 108 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `c549cb7c`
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
- Community 82
- Community 83
- Community 84

## God Nodes (most connected - your core abstractions)
1. `@nestjs/common` - 76 edges
2. `TUserPublic` - 46 edges
3. `apiRequest()` - 44 edges
4. `PrismaService` - 43 edges
5. `requireResponse()` - 33 edges
6. `react` - 30 edges
7. `@nestjs/testing` - 29 edges
8. `EnvConfig` - 28 edges
9. `createAppStore()` - 25 edges
10. `class-validator` - 25 edges

## Surprising Connections (you probably didn't know these)
- `createPrisma()` --calls--> `PrismaService`  [EXTRACTED]
  backend/test/chat-storage.e2e-spec.ts → backend/src/modules/prisma/prisma.service.ts
- `@eslint/js@^10.0.1` --declares--> `@eslint/js`  [EXTRACTED]
  frontend/package.json → backend/package.json
- `typescript@~6.0.2` --declares--> `typescript`  [EXTRACTED]
  frontend/package.json → backend/package.json
- `typescript-eslint@^8.72.1` --declares--> `typescript-eslint`  [EXTRACTED]
  frontend/package.json → backend/package.json
- `eslint@^10.14.0` --declares--> `eslint`  [EXTRACTED]
  frontend/package.json → backend/package.json

## Import Cycles
- None detected.

## Communities (98 total, 22 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.05
Nodes (57): author, description, devDependencies, embedded-postgres@^18.6.0-beta.19, mailparser@^3.14.1, @nestjs/cli@^12.0.0, @nestjs/schematics@^12.0.0, @nestjs/testing@^12.0.1 (+49 more)

### Community 1 - "Community 1"
Cohesion: 0.08
Nodes (13): ConfirmedFact, CreateFactDto, UpdateFactDto, FactsController, CREATE_DTO, FACT, request, FactsModule (+5 more)

### Community 2 - "Community 2"
Cohesion: 0.05
Nodes (51): eslint@^10.14.0, @eslint/js@^10.0.1, @types/node@^24.0.0, typescript@^6.0.2, typescript-eslint@^8.72.1, eslint, @eslint/js, @types/node (+43 more)

### Community 3 - "Community 3"
Cohesion: 0.10
Nodes (6): SocialController, vkUser(), invalid(), SocialService, VkFailure, VkProvider

### Community 4 - "Community 4"
Cohesion: 0.08
Nodes (26): AppModule, BACKEND_ROOT, cookieToken(), DATABASE_DIR, registerAndLogin(), BACKEND_ROOT, cookieToken(), DATABASE_DIR (+18 more)

### Community 5 - "Community 5"
Cohesion: 0.09
Nodes (5): CreatePostDto, PostsController, PostsService, PostsRepository, PostSummary

### Community 6 - "Community 6"
Cohesion: 0.05
Nodes (41): VITE_API_URL, build, depends_on, environment, ports, volumes, args, context (+33 more)

### Community 7 - "Community 7"
Cohesion: 0.11
Nodes (11): Service, CreateServiceDto, UpdateServiceDto, SERVICE_PUBLIC_SELECT, ServiceRepository, CREATE_DTO, request, SERVICE (+3 more)

### Community 8 - "Community 8"
Cohesion: 0.09
Nodes (21): createAppStore(), ProfilePage(), createStore(), fact, profile, showPage(), user, profile (+13 more)

### Community 9 - "Community 9"
Cohesion: 0.11
Nodes (17): TUserForRelation, TUserPublic, CREATED_USER, REGISTRATION, JwtAuthGuard, ATTACHMENT_ID_PIPE, audioExtensions, POST_ID_PIPE (+9 more)

### Community 10 - "Community 10"
Cohesion: 0.11
Nodes (4): TelegramController, TelegramProvider, administratorRights(), TelegramService

### Community 11 - "Community 11"
Cohesion: 0.14
Nodes (28): login(), logout(), me(), register(), credentialsSchema, AuthCredentials, AuthUser, LoginRequest (+20 more)

### Community 12 - "Community 12"
Cohesion: 0.06
Nodes (36): dependencies, argon2@^0.45.1, class-transformer@^0.5.1, class-validator@^0.15.1, cookie-parser@^1.4.7, multer@^2.5.0, @nestjs/common@^12.0.1, @nestjs/config@^12.1.1 (+28 more)

### Community 13 - "Community 13"
Cohesion: 0.09
Nodes (28): "users", users_email_key, "confirmed_facts", "master_profiles", master_profiles_user_id_key, "services", "dialogs", dialogs_user_id_client_id_key (+20 more)

### Community 14 - "Community 14"
Cohesion: 0.10
Nodes (6): ProfileDto, ProfileModule, ProfileService, ProfileRepository, ServicesModule, ProfilePublic

### Community 15 - "Community 15"
Cohesion: 0.14
Nodes (29): deleteDialog(), listDialogs(), listMessages(), updateDialog(), Attachment, AttachmentKind, ChatMessage, DialogRequest (+21 more)

### Community 16 - "Community 16"
Cohesion: 0.15
Nodes (27): CreateFactRequest, deleteFact(), UpdateFactRequest, getProfile(), ConfirmedFact, GetProfileResponse, Profile, ProfileRequest (+19 more)

### Community 17 - "Community 17"
Cohesion: 0.08
Nodes (6): TUserPrivate, TUserResponse, AuthController, AuthService, LoginUserDto, RegistrationUserDto

### Community 18 - "Community 18"
Cohesion: 0.12
Nodes (10): CREATED_USER, REGISTRATION, AuthRepository, TokenController, TokenModule, TokenService, TokenPayload, argon2 (+2 more)

### Community 19 - "Community 19"
Cohesion: 0.10
Nodes (10): EnvConfig, Env, CREATED_ROW, RELATION_USER, JwtStrategy, readCookie(), ATTACHMENT_PUBLIC_SELECT, DIALOG_PUBLIC_SELECT (+2 more)

### Community 20 - "Community 20"
Cohesion: 0.11
Nodes (5): AppController, AppService, HealthController, HealthStatus, PrismaService

### Community 21 - "Community 21"
Cohesion: 0.11
Nodes (13): toDto(), validatePayload(), toDto(), VALID, validatePayload(), toDto(), validatePayload(), UpdatePostDto (+5 more)

### Community 22 - "Community 22"
Cohesion: 0.11
Nodes (9): ATTACHMENT_LIMITS, DIALOG_ID_PIPE, MESSAGE_FILES_INTERCEPTOR, CreateMessageDto, toDto(), validatePayload(), toDto(), validatePayload() (+1 more)

### Community 23 - "Community 23"
Cohesion: 0.11
Nodes (3): ChatController, toUpload(), UpdateMessageDto

### Community 24 - "Community 24"
Cohesion: 0.07
Nodes (25): compilerOptions, rootDir, exclude, extends, include, compilerOptions, allowSyntheticDefaultImports, declaration (+17 more)

### Community 25 - "Community 25"
Cohesion: 0.11
Nodes (9): EnvModule, envSchema, validEnv, AuthModule, ChatModule, HealthModule, PostsModule, PrismaModule (+1 more)

### Community 26 - "Community 26"
Cohesion: 0.22
Nodes (19): createDialog(), sendMessage(), toDialogBody(), transcribeAudio(), createFact(), throwFactError(), updateFact(), saveProfile() (+11 more)

### Community 27 - "Community 27"
Cohesion: 0.13
Nodes (9): SocialModule, Member, TelegramChat, TelegramRejected, TelegramUpdate, Result, VkCredentials, VkGrant (+1 more)

### Community 28 - "Community 28"
Cohesion: 0.16
Nodes (8): App(), ChatPage(), AuthLayout(), MainLayout(), NotFoundPage(), items, Navigation(), react-router

### Community 29 - "Community 29"
Cohesion: 0.18
Nodes (9): attachmentKindOf(), classifyAttachment(), normalizeFileName(), PHOTO_MIME_TYPES, safeExtension(), storageKeyFor(), AttachmentSummary, PreparedAttachment (+1 more)

### Community 30 - "Community 30"
Cohesion: 0.12
Nodes (9): DialogFormState, ChatIconButton(), icons, Props, EditableMessage(), close(), save(), PostGenerationForm() (+1 more)

### Community 31 - "Community 31"
Cohesion: 0.12
Nodes (7): InputProps, LoadingSkeleton(), LoadingSkeletonProps, Props, ProtectedRoute(), TextareaProps, show()

### Community 32 - "Community 32"
Cohesion: 0.31
Nodes (15): useAppDispatch, useAppSelector, Input(), Textarea(), DialogFormModal(), DialogFormModalProps, EditServiceForm(), Drafts (+7 more)

### Community 33 - "Community 33"
Cohesion: 0.14
Nodes (12): corsOptions, isAllowedOrigin(), localOrigins, CsrfGuard, BACKEND_ROOT, bearer(), createProfileFor(), DATABASE_DIR (+4 more)

### Community 34 - "Community 34"
Cohesion: 0.12
Nodes (10): AttachmentsService, ChatService, BACKEND_ROOT, createPrisma(), createServices(), DATABASE_DIR, DIALOG_BODY, listFiles() (+2 more)

### Community 35 - "Community 35"
Cohesion: 0.10
Nodes (7): dialog, dialogValues, first, second, secondDialog, profile, values

### Community 36 - "Community 36"
Cohesion: 0.10
Nodes (19): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+11 more)

### Community 37 - "Community 37"
Cohesion: 0.18
Nodes (12): APPROVED, DRAFT, NOW, POST_PUBLIC_SELECT, APPROVED, DRAFT, NOW, POST_SELECT (+4 more)

### Community 38 - "Community 38"
Cohesion: 0.19
Nodes (8): LoginForm(), LoginPage(), RegisterForm(), RegisterPage(), FormContainer(), FormContainerProps, AuthForm(), Field

### Community 39 - "Community 39"
Cohesion: 0.21
Nodes (16): Chat, getTelegram(), post(), Publication, publishTelegram(), startTelegram(), TelegramStatus, updateTelegram() (+8 more)

### Community 40 - "Community 40"
Cohesion: 0.11
Nodes (7): AttachmentsController, contentDisposition(), CREATE_DIALOG_DTO, DIALOG, MESSAGE, NOW, request

### Community 41 - "Community 41"
Cohesion: 0.17
Nodes (7): toChatMessage(), ChatRepository, ChatMessage, CreateMessageResult, MessageUploads, StoredMessage, StoredMessageResult

### Community 42 - "Community 42"
Cohesion: 0.16
Nodes (12): validator@^13.15.35, factMessages, factSchema, fieldByMessage, fieldByNormalizedMessage, normalize(), ProfileField, profileMessages (+4 more)

### Community 43 - "Community 43"
Cohesion: 0.15
Nodes (11): AppDispatch, RootState, sessionMiddleware(), store, SavedPost, advanceSessionVersion(), ApiRequestOptions, getErrorMessages() (+3 more)

### Community 44 - "Community 44"
Cohesion: 0.22
Nodes (11): Button(), ButtonProps, ConfirmationDialog(), Props, Drafts, FactValues, key(), readFactDrafts() (+3 more)

### Community 45 - "Community 45"
Cohesion: 0.21
Nodes (13): ChatFeed(), ChatFeedProps, formatTime(), timeFormatter, DialogList(), DialogListProps, dateTimeFormatter, formatDateTime() (+5 more)

### Community 47 - "Community 47"
Cohesion: 0.12
Nodes (3): Props, dialog, message

### Community 48 - "Community 48"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 49 - "Community 49"
Cohesion: 0.17
Nodes (13): attachmentPathById(), attachmentUrl(), createClientId(), dialogFormMessages, dialogSchema, ATTACHMENT_LIMITS, chatMessages, isPhotoFile() (+5 more)

### Community 50 - "Community 50"
Cohesion: 0.12
Nodes (7): dialog, first, renderApp(), Route, second, secondDialog, user

### Community 51 - "Community 51"
Cohesion: 0.17
Nodes (8): AttachmentChip(), ChatComposer(), ChatComposerProps, SendMessagePayload, Recording, recordingTypes, releaseMicrophone(), VoiceInput()

### Community 52 - "Community 52"
Cohesion: 0.30
Nodes (11): captureVkCallback(), getVkConnection(), startVkConnection(), takeVkCallback(), updateVkConnection(), VkCallback, VkConnectionStatus, errorMessage() (+3 more)

### Community 54 - "Community 54"
Cohesion: 0.15
Nodes (13): scripts, build, format, lint, start, start:debug, start:dev, start:prod (+5 more)

### Community 55 - "Community 55"
Cohesion: 0.19
Nodes (11): updateMessage(), GenerationReply, GenerationRequest, requestPostGeneration(), AUTH_LOGIN, AUTH_LOGOUT, AUTH_ME, AUTH_REGISTER (+3 more)

### Community 56 - "Community 56"
Cohesion: 0.21
Nodes (3): GeneratePostDto, ChatDto, PublishDto

### Community 57 - "Community 57"
Cohesion: 0.23
Nodes (7): completion, POLZA_REQUEST_BYTES, PolzaClient, PolzaPart, readProviderResponse(), brief, photo

### Community 58 - "Community 58"
Cohesion: 0.27
Nodes (4): normalizeDescription(), CreateDialogInput, DialogSummary, UpdateDialogInput

### Community 59 - "Community 59"
Cohesion: 0.20
Nodes (4): CreateDialogDto, toDto(), VALID, validatePayload()

### Community 61 - "Community 61"
Cohesion: 0.27
Nodes (6): createPostDraft(), GeneratedDraft(), save(), Props, Props, Result

### Community 62 - "Community 62"
Cohesion: 0.22
Nodes (8): sharp@^0.35.5, POLZA_TIMEOUT_MS, generationSchema, instructions, knowledge, parsePostGeneration(), textSchema, sharp

### Community 63 - "Community 63"
Cohesion: 0.20
Nodes (3): emptyValues, Field, ProfileValues

### Community 65 - "Community 65"
Cohesion: 0.22
Nodes (8): DIALOG, DOCUMENT, NOW, PHOTO, PREPARED_DOCUMENT, PREPARED_PHOTO, STORED_MESSAGE, stream

### Community 66 - "Community 66"
Cohesion: 0.22
Nodes (7): DIALOG, DIALOG_SELECT, MESSAGE, MESSAGE_ORDER, MESSAGE_SELECT, NOW, PREPARED

### Community 67 - "Community 67"
Cohesion: 0.22
Nodes (9): dependencies, react@^19.3.1, react-dom@^19.3.1, react-redux@^9.3.1, react-router@^8.5.1, @reduxjs/toolkit@^2.14.0, zod@^4.6.7, zod (+1 more)

### Community 68 - "Community 68"
Cohesion: 0.42
Nodes (6): CreateServiceRequest, deleteService(), fieldsByMessage, UpdateServiceRequest, serviceMessages, serviceSchema

### Community 69 - "Community 69"
Cohesion: 0.25
Nodes (7): collection, compilerOptions, assets, deleteOutDir, watchAssets, $schema, sourceRoot

### Community 70 - "Community 70"
Cohesion: 0.29
Nodes (6): env, node, rules, typescript/no-explicit-any, typescript/no-floating-promises, $schema

### Community 72 - "Community 72"
Cohesion: 0.33
Nodes (5): ProfileForm(), toValues(), renderForm(), user, values

### Community 73 - "Community 73"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 74 - "Community 74"
Cohesion: 0.33
Nodes (4): @tailwindcss/vite@^4.3.0, @vitejs/plugin-react@^6.1.2, @tailwindcss/vite, @vitejs/plugin-react

### Community 75 - "Community 75"
Cohesion: 0.40
Nodes (4): dotenv@^18.0.9, prisma@^7.10.1, dotenv, prisma

### Community 78 - "Community 78"
Cohesion: 0.40
Nodes (5): scripts, build, dev, lint, preview

### Community 79 - "Community 79"
Cohesion: 0.40
Nodes (3): ApiNetworkError, credentials, user

### Community 80 - "Community 80"
Cohesion: 0.67
Nodes (3): eslint-config-prettier@^10.1.8, eslint-config-prettier, eslint-config-prettier@^10.1.8

### Community 81 - "Community 81"
Cohesion: 0.67
Nodes (3): globals@^17.13.0, globals, globals@^17.13.0

### Community 82 - "Community 82"
Cohesion: 0.67
Nodes (3): oxlint@^1.58.0, oxlint, oxlint@^1.90.0

## Knowledge Gaps
- **1 isolated node(s):** `RFC-5987`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 631 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **22 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@nestjs/common` connect `Community 37` to `Community 0`, `Community 1`, `Community 4`, `Community 7`, `Community 9`, `Community 12`, `Community 14`, `Community 18`, `Community 19`, `Community 20`, `Community 22`, `Community 25`, `Community 27`, `Community 29`, `Community 33`, `Community 40`, `Community 57`, `Community 62`, `Community 65`?**
  _High betweenness centrality (0.238) - this node is a cross-community bridge._
- **What connects `RFC-5987` to the rest of the system?**
  _1 weakly-connected nodes found - possible missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.047186932849364795 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Community 30` to `Community 32`, `Community 2`, `Community 67`, `Community 38`, `Community 71`, `Community 39`, `Community 44`, `Community 45`, `Community 47`, `Community 63`, `Community 51`, `Community 52`, `Community 28`, `Community 61`, `Community 31`?**
  _High betweenness centrality (0.075) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.08013468013468013 - nodes in this community are weakly interconnected._
- **Why does `TUserPublic` connect `Community 9` to `Community 1`, `Community 5`, `Community 7`, `Community 40`, `Community 14`, `Community 17`, `Community 18`, `Community 19`, `Community 53`, `Community 22`, `Community 23`, `Community 60`?**
  _High betweenness centrality (0.054) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.05203619909502263 - nodes in this community are weakly interconnected._