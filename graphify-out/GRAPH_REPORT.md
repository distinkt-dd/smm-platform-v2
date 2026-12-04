# Graph Report - smm-telegram-integration  (2026-12-04)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 1671 nodes · 4071 edges · 85 communities (60 shown, 25 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 105 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `f1a8e048`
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

## God Nodes (most connected - your core abstractions)
1. `@nestjs/common` - 75 edges
2. `TUserPublic` - 46 edges
3. `PrismaService` - 43 edges
4. `apiRequest()` - 43 edges
5. `Button()` - 34 edges
6. `requireResponse()` - 32 edges
7. `@nestjs/testing` - 29 edges
8. `EnvConfig` - 28 edges
9. `react` - 28 edges
10. `ProfilePage()` - 27 edges

## Surprising Connections (you probably didn't know these)
- `createPrisma()` --calls--> `PrismaService`  [EXTRACTED]
  backend/test/chat-storage.e2e-spec.ts → backend/src/modules/prisma/prisma.service.ts
- `createStore()` --calls--> `createAppStore()`  [EXTRACTED]
  frontend/tests/chat-store.test.ts → frontend/src/app/store/index.ts
- `renderForm()` --calls--> `ProfileForm()`  [EXTRACTED]
  frontend/tests/profile-form.test.tsx → frontend/src/widgets/profile/ProfileForm.tsx
- `eslint@^10.14.0` --declares--> `eslint`  [EXTRACTED]
  frontend/package.json → backend/package.json
- `eslint-config-prettier@^10.1.8` --declares--> `eslint-config-prettier`  [EXTRACTED]
  frontend/package.json → backend/package.json

## Import Cycles
- None detected.

## Communities (85 total, 25 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.08
Nodes (56): createFact(), CreateFactRequest, deleteFact(), throwFactError(), updateFact(), UpdateFactRequest, factMessages, factSchema (+48 more)

### Community 1 - "Community 1"
Cohesion: 0.05
Nodes (20): CreatePostDto, UpdatePostDto, PostsController, DRAFT, NOW, request, PostsService, APPROVED (+12 more)

### Community 2 - "Community 2"
Cohesion: 0.08
Nodes (49): dialogFormMessages, dialogSchema, ATTACHMENT_LIMITS, chatMessages, isPhotoFile(), messageSchema, PHOTO_MIME_TYPES, GenerationRequest (+41 more)

### Community 3 - "Community 3"
Cohesion: 0.05
Nodes (57): author, description, devDependencies, embedded-postgres@^18.6.0-beta.19, mailparser@^3.14.1, @nestjs/cli@^12.0.0, @nestjs/schematics@^12.0.0, @nestjs/testing@^12.0.1 (+49 more)

### Community 4 - "Community 4"
Cohesion: 0.05
Nodes (54): eslint@^10.14.0, eslint-config-prettier@^10.1.8, globals@^17.13.0, oxlint@^1.58.0, @types/node@^24.0.0, typescript-eslint@^8.72.1, eslint, eslint-config-prettier (+46 more)

### Community 5 - "Community 5"
Cohesion: 0.08
Nodes (12): ConfirmedFact, CreateFactDto, UpdateFactDto, FactsController, CREATE_DTO, FACT, request, FactsService (+4 more)

### Community 6 - "Community 6"
Cohesion: 0.07
Nodes (26): AppModule, BACKEND_ROOT, cookieToken(), DATABASE_DIR, registerAndLogin(), BACKEND_ROOT, cookieToken(), DATABASE_DIR (+18 more)

### Community 7 - "Community 7"
Cohesion: 0.10
Nodes (6): SocialController, vkUser(), invalid(), SocialService, VkFailure, VkProvider

### Community 8 - "Community 8"
Cohesion: 0.08
Nodes (23): toDto(), validatePayload(), DIALOG_ID_PIPE, MESSAGE_FILES_INTERCEPTOR, UploadedFile, toDto(), VALID, validatePayload() (+15 more)

### Community 9 - "Community 9"
Cohesion: 0.12
Nodes (33): login(), register(), attachmentPathById(), createClientId(), createDialog(), deleteDialog(), listDialogs(), listMessages() (+25 more)

### Community 10 - "Community 10"
Cohesion: 0.05
Nodes (41): VITE_API_URL, build, depends_on, environment, ports, volumes, args, context (+33 more)

### Community 11 - "Community 11"
Cohesion: 0.12
Nodes (11): Service, CreateServiceDto, UpdateServiceDto, SERVICE_PUBLIC_SELECT, ServiceRepository, CREATE_DTO, request, SERVICE (+3 more)

### Community 12 - "Community 12"
Cohesion: 0.09
Nodes (8): ProfileDto, FactsModule, ProfileController, ProfileModule, ProfileService, ProfileRepository, ServicesModule, ProfilePublic

### Community 13 - "Community 13"
Cohesion: 0.05
Nodes (39): dependencies, argon2@^0.45.1, class-transformer@^0.5.1, class-validator@^0.15.1, cookie-parser@^1.4.7, multer@^2.5.0, @nestjs/common@^12.0.1, @nestjs/config@^12.1.1 (+31 more)

### Community 14 - "Community 14"
Cohesion: 0.09
Nodes (12): TUserForRelation, TUserPrivate, TUserResponse, AuthService, CREATED_USER, REGISTRATION, LoginUserDto, AuthRepository (+4 more)

### Community 15 - "Community 15"
Cohesion: 0.09
Nodes (28): "users", users_email_key, "confirmed_facts", "master_profiles", master_profiles_user_id_key, "services", "dialogs", dialogs_user_id_client_id_key (+20 more)

### Community 16 - "Community 16"
Cohesion: 0.10
Nodes (16): completion, POLZA_REQUEST_BYTES, POLZA_TIMEOUT_MS, PolzaClient, PolzaPart, readCompletion(), brief, photo (+8 more)

### Community 17 - "Community 17"
Cohesion: 0.15
Nodes (17): captureVkCallback(), getVkConnection(), startVkConnection(), takeVkCallback(), updateVkConnection(), VkCallback, VkConnectionStatus, Button() (+9 more)

### Community 18 - "Community 18"
Cohesion: 0.10
Nodes (8): AppController, AppService, EnvModule, AuthModule, HealthModule, PostsModule, PrismaModule, SocialModule

### Community 19 - "Community 19"
Cohesion: 0.10
Nodes (15): normalizeDescription(), ATTACHMENT_PUBLIC_SELECT, ChatRepository, DIALOG_PUBLIC_SELECT, MESSAGE_PUBLIC_SELECT, DIALOG, DIALOG_SELECT, MESSAGE (+7 more)

### Community 20 - "Community 20"
Cohesion: 0.16
Nodes (16): ATTACHMENT_LIMITS, attachmentKindOf(), classifyAttachment(), normalizeFileName(), PHOTO_MIME_TYPES, safeExtension(), storageKeyFor(), toChatMessage() (+8 more)

### Community 22 - "Community 22"
Cohesion: 0.15
Nodes (15): createAppStore(), ProfilePage(), fact, profile, showPage(), user, profile, profile (+7 more)

### Community 23 - "Community 23"
Cohesion: 0.14
Nodes (11): VkRequestUser, Member, TelegramChat, TelegramProvider, TelegramRejected, TelegramUpdate, administratorRights(), Result (+3 more)

### Community 24 - "Community 24"
Cohesion: 0.07
Nodes (25): compilerOptions, rootDir, exclude, extends, include, compilerOptions, allowSyntheticDefaultImports, declaration (+17 more)

### Community 25 - "Community 25"
Cohesion: 0.09
Nodes (9): AttachmentsController, contentDisposition(), CREATE_DIALOG_DTO, DIALOG, MESSAGE, NOW, request, ChatService (+1 more)

### Community 26 - "Community 26"
Cohesion: 0.20
Nodes (10): TUserPublic, CREATED_USER, REGISTRATION, JwtAuthGuard, ATTACHMENT_ID_PIPE, POST_ID_PIPE, AuthenticatedRequest, ConfirmVkDto (+2 more)

### Community 27 - "Community 27"
Cohesion: 0.19
Nodes (17): logout(), me(), credentialsSchema, AuthCredentials, AuthUser, LoginRequest, LoginResponse, MeResponse (+9 more)

### Community 28 - "Community 28"
Cohesion: 0.14
Nodes (6): CREATED_ROW, RELATION_USER, HealthController, HealthStatus, PrismaService, @nestjs/testing

### Community 30 - "Community 30"
Cohesion: 0.18
Nodes (8): App(), store, AuthLayout(), NotFoundPage(), Props, ProtectedRoute(), show(), react-router

### Community 31 - "Community 31"
Cohesion: 0.10
Nodes (19): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+11 more)

### Community 32 - "Community 32"
Cohesion: 0.15
Nodes (11): corsOptions, isAllowedOrigin(), localOrigins, CsrfGuard, BACKEND_ROOT, bearer(), createProfileFor(), DATABASE_DIR (+3 more)

### Community 33 - "Community 33"
Cohesion: 0.13
Nodes (5): EnvConfig, Env, envSchema, validEnv, startApp()

### Community 35 - "Community 35"
Cohesion: 0.19
Nodes (8): LoginForm(), LoginPage(), RegisterForm(), RegisterPage(), FormContainer(), FormContainerProps, AuthForm(), Field

### Community 36 - "Community 36"
Cohesion: 0.16
Nodes (3): AttachmentsService, StorageService, createServices()

### Community 37 - "Community 37"
Cohesion: 0.14
Nodes (10): AppDispatch, RootState, sessionMiddleware(), advanceSessionVersion(), setSessionExpiredHandler(), renderForm(), user, values (+2 more)

### Community 38 - "Community 38"
Cohesion: 0.21
Nodes (5): TokenController, TokenModule, TokenService, TokenPayload, @nestjs/jwt

### Community 39 - "Community 39"
Cohesion: 0.18
Nodes (14): authReducer, authSlice, createInitialAuthState(), initialRequest(), Operation, RequestState, loginThunk, logoutThunk (+6 more)

### Community 40 - "Community 40"
Cohesion: 0.40
Nodes (12): ProfileRequestError, useAppDispatch, useAppSelector, EditServiceForm(), Drafts, key(), readServiceDrafts(), ServiceValues (+4 more)

### Community 41 - "Community 41"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 43 - "Community 43"
Cohesion: 0.17
Nodes (10): Input(), InputProps, Textarea(), TextareaProps, DialogFormModal(), emptyValues, Field, ProfileForm() (+2 more)

### Community 44 - "Community 44"
Cohesion: 0.26
Nodes (14): Chat, getTelegram(), post(), Publication, publishTelegram(), startTelegram(), TelegramStatus, updateTelegram() (+6 more)

### Community 46 - "Community 46"
Cohesion: 0.23
Nodes (12): attachmentUrl(), createPostDraft(), ChatFeed(), ChatFeedProps, formatTime(), timeFormatter, ChatIconButton(), icons (+4 more)

### Community 47 - "Community 47"
Cohesion: 0.14
Nodes (7): dialog, first, renderApp(), Route, second, secondDialog, user

### Community 48 - "Community 48"
Cohesion: 0.15
Nodes (13): scripts, build, format, lint, start, start:debug, start:dev, start:prod (+5 more)

### Community 49 - "Community 49"
Cohesion: 0.26
Nodes (5): MainLayout(), Logo(), Header(), items, Navigation()

### Community 50 - "Community 50"
Cohesion: 0.18
Nodes (7): BACKEND_ROOT, createPrisma(), DATABASE_DIR, DIALOG_BODY, listFiles(), PNG, UPLOAD_DIR

### Community 51 - "Community 51"
Cohesion: 0.20
Nodes (10): dependencies, react@^19.3.1, react-dom@^19.3.1, react-redux@^9.3.1, react-router@^8.5.1, @reduxjs/toolkit@^2.14.0, validator@^13.15.35, zod@^4.6.7 (+2 more)

### Community 52 - "Community 52"
Cohesion: 0.40
Nodes (7): Drafts, FactValues, key(), readFactDrafts(), validValues(), writeFactDraft(), FactsList()

### Community 53 - "Community 53"
Cohesion: 0.22
Nodes (8): DIALOG, DOCUMENT, NOW, PHOTO, PREPARED_DOCUMENT, PREPARED_PHOTO, STORED_MESSAGE, stream

### Community 54 - "Community 54"
Cohesion: 0.22
Nodes (6): createStore(), dialog, dialogValues, first, second, secondDialog

### Community 55 - "Community 55"
Cohesion: 0.25
Nodes (7): collection, compilerOptions, assets, deleteOutDir, watchAssets, $schema, sourceRoot

### Community 56 - "Community 56"
Cohesion: 0.29
Nodes (6): env, node, rules, typescript/no-explicit-any, typescript/no-floating-promises, $schema

### Community 59 - "Community 59"
Cohesion: 0.33
Nodes (5): login(), profile, service, showPage(), user

### Community 61 - "Community 61"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 62 - "Community 62"
Cohesion: 0.33
Nodes (4): @tailwindcss/vite@^4.3.0, @vitejs/plugin-react@^6.1.2, @tailwindcss/vite, @vitejs/plugin-react

### Community 63 - "Community 63"
Cohesion: 0.40
Nodes (4): dotenv@^18.0.9, prisma@^7.10.1, dotenv, prisma

### Community 66 - "Community 66"
Cohesion: 0.40
Nodes (5): scripts, build, dev, lint, preview

### Community 67 - "Community 67"
Cohesion: 0.67
Nodes (3): @eslint/js@^10.0.1, @eslint/js, @eslint/js@^10.0.1

### Community 68 - "Community 68"
Cohesion: 0.67
Nodes (3): typescript@^6.0.2, typescript, typescript@~6.0.2

### Community 69 - "Community 69"
Cohesion: 1.00
Nodes (3): EditableMessage(), close(), save()

## Knowledge Gaps
- **1 isolated node(s):** `RFC-5987`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 585 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **25 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@nestjs/common` connect `Community 23` to `Community 1`, `Community 3`, `Community 5`, `Community 6`, `Community 8`, `Community 11`, `Community 12`, `Community 13`, `Community 14`, `Community 16`, `Community 18`, `Community 19`, `Community 20`, `Community 25`, `Community 26`, `Community 28`, `Community 32`, `Community 33`, `Community 38`, `Community 53`?**
  _High betweenness centrality (0.260) - this node is a cross-community bridge._
- **What connects `RFC-5987` to the rest of the system?**
  _1 weakly-connected nodes found - possible missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.07552973342447027 - nodes in this community are weakly interconnected._
- **Why does `TUserPublic` connect `Community 26` to `Community 1`, `Community 34`, `Community 5`, `Community 8`, `Community 42`, `Community 11`, `Community 12`, `Community 45`, `Community 14`, `Community 25`, `Community 29`?**
  _High betweenness centrality (0.101) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.054244306418219465 - nodes in this community are weakly interconnected._
- **Why does `PrismaService` connect `Community 28` to `Community 32`, `Community 1`, `Community 33`, `Community 5`, `Community 6`, `Community 7`, `Community 11`, `Community 12`, `Community 14`, `Community 16`, `Community 18`, `Community 19`, `Community 50`, `Community 23`?**
  _High betweenness centrality (0.053) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.07594381035996488 - nodes in this community are weakly interconnected._