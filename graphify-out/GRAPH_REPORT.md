# Graph Report - smm-platform-v2  (2026-12-04)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 1568 nodes · 3673 edges · 82 communities (60 shown, 22 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 90 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `dbe37915`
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

## God Nodes (most connected - your core abstractions)
1. `@nestjs/common` - 68 edges
2. `TUserPublic` - 42 edges
3. `PrismaService` - 38 edges
4. `apiRequest()` - 35 edges
5. `@nestjs/testing` - 29 edges
6. `EnvConfig` - 25 edges
7. `createAppStore()` - 24 edges
8. `requireResponse()` - 24 edges
9. `ValidationError` - 23 edges
10. `react` - 23 edges

## Surprising Connections (you probably didn't know these)
- `createPrisma()` --calls--> `PrismaService`  [EXTRACTED]
  backend/test/chat-storage.e2e-spec.ts → backend/src/modules/prisma/prisma.service.ts
- `submit()` --calls--> `validate()`  [EXTRACTED]
  frontend/src/widgets/chat/DialogFormModal.tsx → frontend/src/shared/lib/validate.ts
- `createStore()` --calls--> `createAppStore()`  [EXTRACTED]
  frontend/tests/chat-store.test.ts → frontend/src/app/store/index.ts
- `renderForm()` --calls--> `ProfileForm()`  [EXTRACTED]
  frontend/tests/profile-form.test.tsx → frontend/src/widgets/profile/ProfileForm.tsx
- `handleSubmit()` --calls--> `saveProfileThunk`  [EXTRACTED]
  frontend/src/widgets/profile/ProfileForm.tsx → frontend/src/entities/profile/model/thunks/profile-thunks.ts

## Import Cycles
- None detected.

## Communities (82 total, 22 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.06
Nodes (17): CreatePostDto, UpdatePostDto, PostsController, PostsService, APPROVED, DRAFT, NOW, POST_PUBLIC_SELECT (+9 more)

### Community 1 - "Community 1"
Cohesion: 0.05
Nodes (56): eslint@^10.14.0, @eslint/js@^10.0.1, globals@^17.13.0, oxlint@^1.58.0, @types/node@^24.0.0, typescript@^6.0.2, typescript-eslint@^8.72.1, eslint (+48 more)

### Community 2 - "Community 2"
Cohesion: 0.09
Nodes (9): SocialController, vkUser(), invalid(), SocialService, VkRequestUser, VkCredentials, VkFailure, VkGrant (+1 more)

### Community 3 - "Community 3"
Cohesion: 0.05
Nodes (55): author, description, devDependencies, mailparser@^3.14.1, @nestjs/cli@^12.0.0, @nestjs/schematics@^12.0.0, @nestjs/testing@^12.0.1, oxlint-tsgolint@^7.0.2001 (+47 more)

### Community 4 - "Community 4"
Cohesion: 0.08
Nodes (12): Service, CreateServiceDto, UpdateServiceDto, SERVICE_PUBLIC_SELECT, ServiceRepository, ServicesController, CREATE_DTO, request (+4 more)

### Community 5 - "Community 5"
Cohesion: 0.09
Nodes (12): ConfirmedFact, CreateFactDto, UpdateFactDto, FactsController, CREATE_DTO, FACT, request, FactsService (+4 more)

### Community 6 - "Community 6"
Cohesion: 0.11
Nodes (35): validator@^13.15.35, sendMessage(), createFact(), throwFactError(), updateFact(), getProfile(), saveProfile(), fieldByMessage (+27 more)

### Community 7 - "Community 7"
Cohesion: 0.10
Nodes (33): attachmentPathById(), createClientId(), createDialog(), deleteDialog(), listDialogs(), listMessages(), toDialogBody(), updateDialog() (+25 more)

### Community 8 - "Community 8"
Cohesion: 0.11
Nodes (33): login(), logout(), me(), register(), credentialsSchema, AuthCredentials, AuthUser, LoginRequest (+25 more)

### Community 9 - "Community 9"
Cohesion: 0.11
Nodes (19): TUserForRelation, TUserPublic, TUserResponse, CREATED_USER, REGISTRATION, JwtAuthGuard, AuthRepository, JwtStrategy (+11 more)

### Community 10 - "Community 10"
Cohesion: 0.05
Nodes (40): dependencies, argon2@^0.45.1, class-transformer@^0.5.1, class-validator@^0.15.1, cookie-parser@^1.4.7, multer@^2.5.0, @nestjs/common@^12.0.1, @nestjs/config@^12.1.1 (+32 more)

### Community 11 - "Community 11"
Cohesion: 0.10
Nodes (7): ProfileDto, FactsModule, ProfileController, ProfileService, ProfileRepository, ServicesModule, ProfilePublic

### Community 12 - "Community 12"
Cohesion: 0.05
Nodes (38): VITE_API_URL, build, depends_on, environment, ports, volumes, args, context (+30 more)

### Community 13 - "Community 13"
Cohesion: 0.09
Nodes (23): attachmentUrl(), WorkType, AttachmentChip(), ChatComposer(), addFiles(), onKeyDown(), onSubmit(), submit() (+15 more)

### Community 14 - "Community 14"
Cohesion: 0.13
Nodes (29): CreateFactRequest, deleteFact(), UpdateFactRequest, factMessages, factSchema, ConfirmedFact, GetProfileResponse, Profile (+21 more)

### Community 15 - "Community 15"
Cohesion: 0.08
Nodes (22): embedded-postgres@^18.6.0-beta.19, supertest@^7.0.0, BACKEND_ROOT, createPrisma(), DATABASE_DIR, DIALOG_BODY, listFiles(), PNG (+14 more)

### Community 16 - "Community 16"
Cohesion: 0.11
Nodes (23): chatSlice, createInitialChatState(), initialRequest(), RequestState, createDialogThunk, loadChatThunk, openDialogThunk, removeDialogThunk (+15 more)

### Community 17 - "Community 17"
Cohesion: 0.11
Nodes (14): normalizeDescription(), toChatMessage(), ATTACHMENT_PUBLIC_SELECT, ChatRepository, DIALOG_PUBLIC_SELECT, MESSAGE_PUBLIC_SELECT, ChatMessage, CreateDialogInput (+6 more)

### Community 18 - "Community 18"
Cohesion: 0.09
Nodes (9): AuthLayout(), MainLayout(), NotFoundPage(), Props, ProtectedRoute(), items, Navigation(), show() (+1 more)

### Community 19 - "Community 19"
Cohesion: 0.11
Nodes (23): "users", users_email_key, "confirmed_facts", "master_profiles", master_profiles_user_id_key, "services", "dialogs", dialogs_user_id_client_id_key (+15 more)

### Community 20 - "Community 20"
Cohesion: 0.11
Nodes (15): Button(), ButtonProps, ConfirmationDialog(), Props, Input(), InputProps, Textarea(), TextareaProps (+7 more)

### Community 21 - "Community 21"
Cohesion: 0.10
Nodes (4): TUserPrivate, AuthController, AuthService, LoginUserDto

### Community 22 - "Community 22"
Cohesion: 0.09
Nodes (10): DIALOG_ID_PIPE, MESSAGE_FILES_INTERCEPTOR, UploadedFile, CreateDialogDto, toDto(), VALID, validatePayload(), toDto() (+2 more)

### Community 23 - "Community 23"
Cohesion: 0.07
Nodes (25): compilerOptions, rootDir, exclude, extends, include, compilerOptions, allowSyntheticDefaultImports, declaration (+17 more)

### Community 24 - "Community 24"
Cohesion: 0.12
Nodes (13): RegistrationUserDto, toDto(), validatePayload(), toDto(), VALID, validatePayload(), toDto(), validatePayload() (+5 more)

### Community 25 - "Community 25"
Cohesion: 0.25
Nodes (18): App(), ProfileRequestError, useAppDispatch, useAppSelector, EditServiceForm(), change(), submit(), Drafts (+10 more)

### Community 26 - "Community 26"
Cohesion: 0.11
Nodes (8): EnvModule, AuthModule, ChatModule, HealthModule, PostsModule, PrismaModule, ProfileModule, SocialModule

### Community 27 - "Community 27"
Cohesion: 0.17
Nodes (8): CREATED_USER, REGISTRATION, TokenController, TokenModule, TokenService, TokenPayload, @nestjs/jwt, @nestjs/testing

### Community 28 - "Community 28"
Cohesion: 0.13
Nodes (3): HealthController, HealthStatus, PrismaService

### Community 29 - "Community 29"
Cohesion: 0.14
Nodes (3): AttachmentDownload, StorageModule, StorageService

### Community 31 - "Community 31"
Cohesion: 0.23
Nodes (10): ATTACHMENT_LIMITS, attachmentKindOf(), classifyAttachment(), normalizeFileName(), PHOTO_MIME_TYPES, safeExtension(), storageKeyFor(), AttachmentSummary (+2 more)

### Community 32 - "Community 32"
Cohesion: 0.19
Nodes (8): LoginForm(), LoginPage(), RegisterForm(), RegisterPage(), FormContainer(), FormContainerProps, AuthForm(), Field

### Community 33 - "Community 33"
Cohesion: 0.10
Nodes (19): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+11 more)

### Community 34 - "Community 34"
Cohesion: 0.15
Nodes (9): AppModule, corsOptions, isAllowedOrigin(), localOrigins, CsrfGuard, BACKEND_ROOT, cookieToken(), DATABASE_DIR (+1 more)

### Community 35 - "Community 35"
Cohesion: 0.11
Nodes (7): AttachmentsController, contentDisposition(), CREATE_DIALOG_DTO, DIALOG, MESSAGE, NOW, request

### Community 36 - "Community 36"
Cohesion: 0.13
Nodes (11): AttachmentsService, ChatService, DIALOG, DOCUMENT, NOW, PHOTO, PREPARED_DOCUMENT, PREPARED_PHOTO (+3 more)

### Community 37 - "Community 37"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 38 - "Community 38"
Cohesion: 0.18
Nodes (5): Env, envSchema, validEnv, CREATED_ROW, RELATION_USER

### Community 39 - "Community 39"
Cohesion: 0.20
Nodes (11): @testing-library/react@^16.3.3, createAppStore(), ProfilePage(), renderApp(), showPage(), profile, profile, service (+3 more)

### Community 40 - "Community 40"
Cohesion: 0.16
Nodes (8): AppDispatch, RootState, sessionMiddleware(), chatReducer, advanceSessionVersion(), setSessionExpiredHandler(), profile, values

### Community 41 - "Community 41"
Cohesion: 0.30
Nodes (11): captureVkCallback(), getVkConnection(), startVkConnection(), takeVkCallback(), updateVkConnection(), VkCallback, VkConnectionStatus, errorMessage() (+3 more)

### Community 43 - "Community 43"
Cohesion: 0.15
Nodes (13): scripts, build, format, lint, start, start:debug, start:dev, start:prod (+5 more)

### Community 44 - "Community 44"
Cohesion: 0.17
Nodes (8): BACKEND_ROOT, cookieToken(), DATABASE_DIR, DIALOG_BODY, PDF, PNG, registerAndLogin(), UPLOAD_DIR

### Community 45 - "Community 45"
Cohesion: 0.15
Nodes (6): dialog, first, Route, second, secondDialog, user

### Community 47 - "Community 47"
Cohesion: 0.33
Nodes (9): Drafts, FactValues, key(), readFactDrafts(), validValues(), writeFactDraft(), FactsList(), remove() (+1 more)

### Community 49 - "Community 49"
Cohesion: 0.24
Nodes (3): CreateMessageDto, toDto(), validatePayload()

### Community 50 - "Community 50"
Cohesion: 0.20
Nodes (5): store, renderForm(), user, values, react-redux

### Community 51 - "Community 51"
Cohesion: 0.22
Nodes (7): DIALOG, DIALOG_SELECT, MESSAGE, MESSAGE_ORDER, MESSAGE_SELECT, NOW, PREPARED

### Community 52 - "Community 52"
Cohesion: 0.31
Nodes (7): BACKEND_ROOT, bearer(), createProfileFor(), DATABASE_DIR, PROFILE_DATA, registerAndLogin(), userWithProfile()

### Community 53 - "Community 53"
Cohesion: 0.22
Nodes (9): dependencies, react@^19.3.1, react-dom@^19.3.1, react-redux@^9.3.1, react-router@^8.5.1, @reduxjs/toolkit@^2.14.0, zod@^4.6.7, zod (+1 more)

### Community 54 - "Community 54"
Cohesion: 0.29
Nodes (6): env, node, rules, typescript/no-explicit-any, typescript/no-floating-promises, $schema

### Community 56 - "Community 56"
Cohesion: 0.29
Nodes (3): fact, profile, user

### Community 58 - "Community 58"
Cohesion: 0.33
Nodes (5): login(), profile, service, showPage(), user

### Community 59 - "Community 59"
Cohesion: 0.33
Nodes (5): collection, compilerOptions, deleteOutDir, $schema, sourceRoot

### Community 60 - "Community 60"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 61 - "Community 61"
Cohesion: 0.33
Nodes (4): @tailwindcss/vite@^4.3.0, @vitejs/plugin-react@^6.1.2, @tailwindcss/vite, @vitejs/plugin-react

### Community 62 - "Community 62"
Cohesion: 0.33
Nodes (5): AUTH_LOGIN, AUTH_LOGOUT, AUTH_ME, AUTH_REGISTER, DIALOGS

### Community 63 - "Community 63"
Cohesion: 0.40
Nodes (4): dotenv@^18.0.9, prisma@^7.10.1, dotenv, prisma

### Community 65 - "Community 65"
Cohesion: 0.40
Nodes (5): scripts, build, dev, lint, preview

### Community 66 - "Community 66"
Cohesion: 0.67
Nodes (3): eslint-config-prettier@^10.1.8, eslint-config-prettier, eslint-config-prettier@^10.1.8

## Knowledge Gaps
- **1 isolated node(s):** `RFC-5987`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 549 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **22 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@nestjs/common` connect `Community 9` to `Community 0`, `Community 2`, `Community 3`, `Community 4`, `Community 5`, `Community 10`, `Community 11`, `Community 15`, `Community 17`, `Community 22`, `Community 26`, `Community 27`, `Community 28`, `Community 29`, `Community 31`, `Community 34`, `Community 35`, `Community 36`, `Community 38`, `Community 44`, `Community 46`, `Community 52`?**
  _High betweenness centrality (0.202) - this node is a cross-community bridge._
- **What connects `RFC-5987` to the rest of the system?**
  _1 weakly-connected nodes found - possible missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.05920745920745921 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Community 20` to `Community 32`, `Community 1`, `Community 7`, `Community 41`, `Community 42`, `Community 13`, `Community 47`, `Community 16`, `Community 18`, `Community 50`, `Community 53`, `Community 57`, `Community 25`?**
  _High betweenness centrality (0.089) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.047619047619047616 - nodes in this community are weakly interconnected._
- **Why does `TUserPublic` connect `Community 9` to `Community 0`, `Community 35`, `Community 4`, `Community 5`, `Community 11`, `Community 21`, `Community 22`, `Community 27`, `Community 30`?**
  _High betweenness centrality (0.062) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.08521303258145363 - nodes in this community are weakly interconnected._