# Graph Report - smm-platform-v2  (2026-11-30)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 1361 nodes · 3175 edges · 73 communities (50 shown, 23 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 58 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `cfe9663a`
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

## God Nodes (most connected - your core abstractions)
1. `@nestjs/common` - 56 edges
2. `TUserPublic` - 34 edges
3. `PrismaService` - 32 edges
4. `apiRequest()` - 31 edges
5. `createAppStore()` - 24 edges
6. `@nestjs/testing` - 24 edges
7. `ValidationError` - 23 edges
8. `ProfilePage()` - 23 edges
9. `useAppSelector` - 23 edges
10. `EnvConfig` - 22 edges

## Surprising Connections (you probably didn't know these)
- `createPrisma()` --calls--> `PrismaService`  [EXTRACTED]
  backend/test/chat-storage.e2e-spec.ts → backend/src/modules/prisma/prisma.service.ts
- `renderForm()` --calls--> `ProfileForm()`  [EXTRACTED]
  frontend/tests/profile-form.test.tsx → frontend/src/widgets/profile/ProfileForm.tsx
- `handleSubmit()` --calls--> `saveProfileThunk`  [EXTRACTED]
  frontend/src/widgets/profile/ProfileForm.tsx → frontend/src/entities/profile/model/thunks/profile-thunks.ts
- `submit()` --calls--> `validate()`  [EXTRACTED]
  frontend/src/widgets/chat/DialogFormModal.tsx → frontend/src/shared/lib/validate.ts
- `createStore()` --calls--> `createAppStore()`  [EXTRACTED]
  frontend/tests/chat-store.test.ts → frontend/src/app/store/index.ts

## Import Cycles
- None detected.

## Communities (73 total, 23 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.05
Nodes (57): ProfileRequestError, AuthLayout(), MainLayout(), LoginForm(), LoginPage(), NotFoundPage(), ProfilePage(), RegisterForm() (+49 more)

### Community 1 - "Community 1"
Cohesion: 0.07
Nodes (59): createFact(), CreateFactRequest, deleteFact(), throwFactError(), updateFact(), UpdateFactRequest, factMessages, factSchema (+51 more)

### Community 2 - "Community 2"
Cohesion: 0.05
Nodes (20): TUserForRelation, TUserPrivate, TUserPublic, TUserResponse, AuthController, CREATED_USER, REGISTRATION, AuthService (+12 more)

### Community 3 - "Community 3"
Cohesion: 0.05
Nodes (55): author, description, devDependencies, mailparser@^3.14.1, @nestjs/cli@^12.0.0, @nestjs/schematics@^12.0.0, @nestjs/testing@^12.0.1, oxlint-tsgolint@^7.0.2001 (+47 more)

### Community 4 - "Community 4"
Cohesion: 0.05
Nodes (53): @eslint/js@^10.0.1, globals@^17.13.0, oxlint@^1.58.0, @types/node@^24.0.0, typescript@^6.0.2, typescript-eslint@^8.72.1, @eslint/js, globals (+45 more)

### Community 5 - "Community 5"
Cohesion: 0.08
Nodes (13): ConfirmedFact, CreateFactDto, UpdateFactDto, FactsController, CREATE_DTO, FACT, request, FactsModule (+5 more)

### Community 6 - "Community 6"
Cohesion: 0.05
Nodes (38): dependencies, argon2@^0.45.1, class-transformer@^0.5.1, class-validator@^0.15.1, cookie-parser@^1.4.7, multer@^2.5.0, @nestjs/common@^12.0.1, @nestjs/core@^12.0.1 (+30 more)

### Community 7 - "Community 7"
Cohesion: 0.10
Nodes (21): attachmentUrl(), DialogRequest, DialogSummary, WorkType, DialogFormState, AttachmentChip(), ChatComposerProps, SendMessagePayload (+13 more)

### Community 8 - "Community 8"
Cohesion: 0.08
Nodes (22): @testing-library/react@^16.3.3, createAppStore(), store, fact, profile, showPage(), user, renderForm() (+14 more)

### Community 9 - "Community 9"
Cohesion: 0.06
Nodes (35): VITE_API_URL, build, depends_on, environment, ports, volumes, args, context (+27 more)

### Community 10 - "Community 10"
Cohesion: 0.14
Nodes (23): login(), logout(), me(), register(), credentialsSchema, AuthCredentials, AuthUser, LoginRequest (+15 more)

### Community 11 - "Community 11"
Cohesion: 0.11
Nodes (18): embedded-postgres@^18.6.0-beta.19, supertest@^7.0.0, AppModule, BACKEND_ROOT, cookieToken(), DATABASE_DIR, registerAndLogin(), DATABASE_DIR (+10 more)

### Community 12 - "Community 12"
Cohesion: 0.08
Nodes (11): App(), Props, ProtectedRoute(), dialog, first, renderApp(), Route, second (+3 more)

### Community 13 - "Community 13"
Cohesion: 0.13
Nodes (23): listDialogs(), listMessages(), chatSlice, createInitialChatState(), initialRequest(), RequestState, ChatRequestError, createChatThunk (+15 more)

### Community 14 - "Community 14"
Cohesion: 0.16
Nodes (5): ProfileDto, ProfileService, ProfileRepository, ProfilePublic, @nestjs/common

### Community 15 - "Community 15"
Cohesion: 0.14
Nodes (15): ATTACHMENT_LIMITS, attachmentKindOf(), classifyAttachment(), PHOTO_MIME_TYPES, toChatMessage(), ATTACHMENT_PUBLIC_SELECT, DIALOG_PUBLIC_SELECT, MESSAGE_PUBLIC_SELECT (+7 more)

### Community 16 - "Community 16"
Cohesion: 0.07
Nodes (25): compilerOptions, rootDir, exclude, extends, include, compilerOptions, allowSyntheticDefaultImports, declaration (+17 more)

### Community 17 - "Community 17"
Cohesion: 0.15
Nodes (20): attachmentPathById(), createClientId(), createDialog(), deleteDialog(), sendMessage(), toDialogBody(), updateDialog(), ApiHttpError (+12 more)

### Community 18 - "Community 18"
Cohesion: 0.13
Nodes (15): normalizeFileName(), safeExtension(), storageKeyFor(), AttachmentsService, DIALOG, DOCUMENT, NOW, PHOTO (+7 more)

### Community 19 - "Community 19"
Cohesion: 0.10
Nodes (10): @nestjs/config@^12.1.1, EnvModule, envSchema, validEnv, AuthModule, ChatModule, HealthModule, PrismaModule (+2 more)

### Community 20 - "Community 20"
Cohesion: 0.14
Nodes (14): toDto(), validatePayload(), toDto(), VALID, validatePayload(), toDto(), validatePayload(), toDto() (+6 more)

### Community 21 - "Community 21"
Cohesion: 0.14
Nodes (6): EnvConfig, Env, CREATED_ROW, RELATION_USER, fromCookie(), JwtStrategy

### Community 22 - "Community 22"
Cohesion: 0.20
Nodes (9): Service, CreateServiceDto, SERVICE_PUBLIC_SELECT, CREATE_DTO, request, SERVICE, ServicesService, CREATE_DTO (+1 more)

### Community 23 - "Community 23"
Cohesion: 0.15
Nodes (6): ChatService, normalizeDescription(), ChatRepository, CreateDialogInput, DialogSummary, createServices()

### Community 25 - "Community 25"
Cohesion: 0.15
Nodes (15): dialogFormMessages, dialogSchema, ATTACHMENT_LIMITS, chatMessages, isPhotoFile(), messageSchema, PHOTO_MIME_TYPES, Attachment (+7 more)

### Community 26 - "Community 26"
Cohesion: 0.10
Nodes (19): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+11 more)

### Community 27 - "Community 27"
Cohesion: 0.17
Nodes (15): "users", users_email_key, "confirmed_facts", "master_profiles", master_profiles_user_id_key, "services", "dialogs", dialogs_user_id_client_id_key (+7 more)

### Community 28 - "Community 28"
Cohesion: 0.11
Nodes (7): AttachmentsController, contentDisposition(), CREATE_DIALOG_DTO, DIALOG, MESSAGE, NOW, request

### Community 29 - "Community 29"
Cohesion: 0.11
Nodes (5): DIALOG_ID_PIPE, MESSAGE_FILES_INTERCEPTOR, UploadedFile, CreateDialogDto, UpdateDialogDto

### Community 30 - "Community 30"
Cohesion: 0.17
Nodes (3): HealthController, HealthStatus, PrismaService

### Community 32 - "Community 32"
Cohesion: 0.14
Nodes (7): AppDispatch, RootState, sessionMiddleware(), advanceSessionVersion(), setSessionExpiredHandler(), profile, values

### Community 33 - "Community 33"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 35 - "Community 35"
Cohesion: 0.16
Nodes (9): ChatPage(), selectDialog(), ChatComposer(), addFiles(), onKeyDown(), onSubmit(), submit(), SidePanel() (+1 more)

### Community 36 - "Community 36"
Cohesion: 0.15
Nodes (13): scripts, build, format, lint, start, start:debug, start:dev, start:prod (+5 more)

### Community 37 - "Community 37"
Cohesion: 0.17
Nodes (8): BACKEND_ROOT, cookieToken(), DATABASE_DIR, DIALOG_BODY, PDF, PNG, registerAndLogin(), UPLOAD_DIR

### Community 39 - "Community 39"
Cohesion: 0.18
Nodes (7): BACKEND_ROOT, createPrisma(), DATABASE_DIR, DIALOG_BODY, listFiles(), PNG, UPLOAD_DIR

### Community 40 - "Community 40"
Cohesion: 0.24
Nodes (9): authReducer, authSlice, createInitialAuthState(), initialRequest(), Operation, RequestState, credentials, user (+1 more)

### Community 42 - "Community 42"
Cohesion: 0.20
Nodes (10): dependencies, react@^19.3.1, react-dom@^19.3.1, react-redux@^9.3.1, react-router@^8.5.1, @reduxjs/toolkit@^2.14.0, validator@^13.15.35, zod@^4.6.7 (+2 more)

### Community 43 - "Community 43"
Cohesion: 0.28
Nodes (3): allowedOrigins, corsOptions, CsrfGuard

### Community 44 - "Community 44"
Cohesion: 0.22
Nodes (7): DIALOG, DIALOG_SELECT, MESSAGE, MESSAGE_ORDER, MESSAGE_SELECT, NOW, PREPARED

### Community 46 - "Community 46"
Cohesion: 0.29
Nodes (6): env, node, rules, typescript/no-explicit-any, typescript/no-floating-promises, $schema

### Community 47 - "Community 47"
Cohesion: 0.38
Nodes (6): loginThunk, registerThunk, toRequestError(), handleSubmit(), credentials, user

### Community 48 - "Community 48"
Cohesion: 0.33
Nodes (5): collection, compilerOptions, deleteOutDir, $schema, sourceRoot

### Community 49 - "Community 49"
Cohesion: 0.33
Nodes (3): JwtAuthGuard, ATTACHMENT_ID_PIPE, RFC-5987

### Community 52 - "Community 52"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 53 - "Community 53"
Cohesion: 0.33
Nodes (4): @tailwindcss/vite@^4.3.0, @vitejs/plugin-react@^6.1.2, @tailwindcss/vite, @vitejs/plugin-react

### Community 54 - "Community 54"
Cohesion: 0.40
Nodes (4): dotenv@^18.0.9, prisma@^7.10.1, dotenv, prisma

### Community 55 - "Community 55"
Cohesion: 0.40
Nodes (5): scripts, build, dev, lint, preview

### Community 56 - "Community 56"
Cohesion: 0.67
Nodes (3): eslint@^10.14.0, eslint, eslint@^10.14.0

### Community 57 - "Community 57"
Cohesion: 0.67
Nodes (3): eslint-config-prettier@^10.1.8, eslint-config-prettier, eslint-config-prettier@^10.1.8

## Knowledge Gaps
- **1 isolated node(s):** `RFC-5987`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 480 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **23 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@nestjs/common` connect `Community 14` to `Community 2`, `Community 3`, `Community 5`, `Community 38`, `Community 6`, `Community 37`, `Community 43`, `Community 11`, `Community 15`, `Community 49`, `Community 18`, `Community 19`, `Community 21`, `Community 22`, `Community 28`, `Community 29`, `Community 30`?**
  _High betweenness centrality (0.199) - this node is a cross-community bridge._
- **What connects `RFC-5987` to the rest of the system?**
  _1 weakly-connected nodes found - possible missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.05192107995846314 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Community 0` to `Community 35`, `Community 4`, `Community 7`, `Community 8`, `Community 42`, `Community 12`?**
  _High betweenness centrality (0.117) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.07226738934056007 - nodes in this community are weakly interconnected._
- **Why does `@nestjs/testing` connect `Community 2` to `Community 3`, `Community 5`, `Community 38`, `Community 37`, `Community 11`, `Community 44`, `Community 14`, `Community 18`, `Community 21`, `Community 22`, `Community 28`, `Community 30`?**
  _High betweenness centrality (0.065) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.05297297297297297 - nodes in this community are weakly interconnected._