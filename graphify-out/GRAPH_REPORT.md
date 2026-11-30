# Graph Report - smm-platform-v2  (2026-11-30)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 1444 nodes · 3413 edges · 65 communities (47 shown, 18 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 80 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `c2addc2e`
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
- Community 47
- Community 48
- Community 49
- Community 50
- Community 51

## God Nodes (most connected - your core abstractions)
1. `@nestjs/common` - 61 edges
2. `PrismaService` - 35 edges
3. `TUserPublic` - 35 edges
4. `apiRequest()` - 35 edges
5. `@nestjs/testing` - 25 edges
6. `EnvConfig` - 24 edges
7. `createAppStore()` - 24 edges
8. `requireResponse()` - 24 edges
9. `ValidationError` - 23 edges
10. `ProfilePage()` - 23 edges

## Surprising Connections (you probably didn't know these)
- `createStore()` --calls--> `createAppStore()`  [EXTRACTED]
  frontend/tests/chat-store.test.ts → frontend/src/app/store/index.ts
- `renderForm()` --calls--> `ProfileForm()`  [EXTRACTED]
  frontend/tests/profile-form.test.tsx → frontend/src/widgets/profile/ProfileForm.tsx
- `handleSubmit()` --calls--> `saveProfileThunk`  [EXTRACTED]
  frontend/src/widgets/profile/ProfileForm.tsx → frontend/src/entities/profile/model/thunks/profile-thunks.ts
- `@eslint/js@^10.0.1` --declares--> `@eslint/js`  [EXTRACTED]
  frontend/package.json → backend/package.json
- `typescript@~6.0.2` --declares--> `typescript`  [EXTRACTED]
  frontend/package.json → backend/package.json

## Import Cycles
- None detected.

## Communities (65 total, 18 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.05
Nodes (79): attachmentPathById(), attachmentUrl(), createClientId(), createDialog(), deleteDialog(), listDialogs(), listMessages(), sendMessage() (+71 more)

### Community 1 - "Community 1"
Cohesion: 0.05
Nodes (56): ProfileRequestError, AuthLayout(), MainLayout(), LoginForm(), LoginPage(), NotFoundPage(), ProfilePage(), RegisterForm() (+48 more)

### Community 2 - "Community 2"
Cohesion: 0.06
Nodes (72): createFact(), CreateFactRequest, deleteFact(), throwFactError(), updateFact(), UpdateFactRequest, factMessages, factSchema (+64 more)

### Community 3 - "Community 3"
Cohesion: 0.06
Nodes (24): class-transformer@^0.5.1, class-validator@^0.15.1, toDto(), validatePayload(), toDto(), VALID, validatePayload(), toDto() (+16 more)

### Community 4 - "Community 4"
Cohesion: 0.05
Nodes (57): author, description, devDependencies, embedded-postgres@^18.6.0-beta.19, mailparser@^3.14.1, @nestjs/cli@^12.0.0, @nestjs/schematics@^12.0.0, @nestjs/testing@^12.0.1 (+49 more)

### Community 5 - "Community 5"
Cohesion: 0.07
Nodes (33): AppModule, BACKEND_ROOT, cookieToken(), DATABASE_DIR, registerAndLogin(), BACKEND_ROOT, cookieToken(), DATABASE_DIR (+25 more)

### Community 6 - "Community 6"
Cohesion: 0.08
Nodes (12): Service, CreateServiceDto, UpdateServiceDto, SERVICE_PUBLIC_SELECT, ServiceRepository, ServicesController, CREATE_DTO, request (+4 more)

### Community 7 - "Community 7"
Cohesion: 0.09
Nodes (12): ConfirmedFact, CreateFactDto, UpdateFactDto, FactsController, CREATE_DTO, FACT, request, FactsService (+4 more)

### Community 8 - "Community 8"
Cohesion: 0.05
Nodes (48): oxlint@^1.58.0, @types/node@^24.0.0, typescript-eslint@^8.72.1, oxlint, @types/node, typescript-eslint, devDependencies, eslint-plugin-react-hooks@^7.1.1 (+40 more)

### Community 9 - "Community 9"
Cohesion: 0.10
Nodes (6): SocialController, vkUser(), invalid(), SocialService, VkFailure, VkProvider

### Community 10 - "Community 10"
Cohesion: 0.08
Nodes (10): TUserResponse, AuthController, CREATED_USER, REGISTRATION, AuthService, LoginUserDto, RegistrationUserDto, JwtAuthGuard (+2 more)

### Community 11 - "Community 11"
Cohesion: 0.13
Nodes (30): login(), logout(), me(), register(), credentialsSchema, AuthCredentials, AuthUser, LoginRequest (+22 more)

### Community 12 - "Community 12"
Cohesion: 0.09
Nodes (11): EnvConfig, Env, TUserForRelation, TUserPrivate, AuthRepository, CREATED_ROW, RELATION_USER, fromCookie() (+3 more)

### Community 13 - "Community 13"
Cohesion: 0.05
Nodes (38): VITE_API_URL, build, depends_on, environment, ports, volumes, args, context (+30 more)

### Community 14 - "Community 14"
Cohesion: 0.06
Nodes (35): dependencies, argon2@^0.45.1, cookie-parser@^1.4.7, multer@^2.5.0, @nestjs/common@^12.0.1, @nestjs/config@^12.1.1, @nestjs/core@^12.0.1, @nestjs/jwt@^12.0.3 (+27 more)

### Community 15 - "Community 15"
Cohesion: 0.08
Nodes (14): App(), store, Props, ProtectedRoute(), dialog, first, renderApp(), Route (+6 more)

### Community 16 - "Community 16"
Cohesion: 0.08
Nodes (13): allowedOrigins, corsOptions, EnvModule, envSchema, validEnv, CsrfGuard, AuthModule, HealthModule (+5 more)

### Community 17 - "Community 17"
Cohesion: 0.09
Nodes (19): toChatMessage(), ATTACHMENT_PUBLIC_SELECT, ChatRepository, DIALOG_PUBLIC_SELECT, MESSAGE_PUBLIC_SELECT, DIALOG, DIALOG_SELECT, MESSAGE (+11 more)

### Community 18 - "Community 18"
Cohesion: 0.10
Nodes (6): AppController, AppService, HealthController, HealthStatus, PrismaService, createPrisma()

### Community 19 - "Community 19"
Cohesion: 0.10
Nodes (17): @testing-library/react@^16.3.3, createAppStore(), credentials, user, fact, profile, showPage(), user (+9 more)

### Community 20 - "Community 20"
Cohesion: 0.07
Nodes (25): compilerOptions, rootDir, exclude, extends, include, compilerOptions, allowSyntheticDefaultImports, declaration (+17 more)

### Community 21 - "Community 21"
Cohesion: 0.13
Nodes (20): "users", users_email_key, "confirmed_facts", "master_profiles", master_profiles_user_id_key, "services", "dialogs", dialogs_user_id_client_id_key (+12 more)

### Community 22 - "Community 22"
Cohesion: 0.12
Nodes (5): AttachmentsService, ChatService, AttachmentDownload, StorageService, createServices()

### Community 23 - "Community 23"
Cohesion: 0.15
Nodes (3): TUserPublic, ChatController, toUpload()

### Community 24 - "Community 24"
Cohesion: 0.11
Nodes (5): DIALOG_ID_PIPE, MESSAGE_FILES_INTERCEPTOR, UploadedFile, CreateDialogDto, UpdateDialogDto

### Community 25 - "Community 25"
Cohesion: 0.14
Nodes (8): ChatModule, AuthenticatedRequest, ConfirmVkDto, VkRequestUser, VkCredentials, VkGrant, StorageModule, @nestjs/common

### Community 26 - "Community 26"
Cohesion: 0.18
Nodes (8): CREATED_USER, REGISTRATION, TokenController, TokenService, TokenPayload, argon2, @nestjs/jwt, @nestjs/testing

### Community 27 - "Community 27"
Cohesion: 0.10
Nodes (19): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+11 more)

### Community 28 - "Community 28"
Cohesion: 0.11
Nodes (7): AttachmentsController, contentDisposition(), CREATE_DIALOG_DTO, DIALOG, MESSAGE, NOW, request

### Community 29 - "Community 29"
Cohesion: 0.14
Nodes (7): AppDispatch, RootState, sessionMiddleware(), advanceSessionVersion(), setSessionExpiredHandler(), profile, values

### Community 30 - "Community 30"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 31 - "Community 31"
Cohesion: 0.33
Nodes (9): ATTACHMENT_LIMITS, attachmentKindOf(), classifyAttachment(), normalizeFileName(), PHOTO_MIME_TYPES, safeExtension(), storageKeyFor(), PreparedAttachment (+1 more)

### Community 32 - "Community 32"
Cohesion: 0.15
Nodes (13): scripts, build, format, lint, start, start:debug, start:dev, start:prod (+5 more)

### Community 33 - "Community 33"
Cohesion: 0.18
Nodes (11): dependencies, react@^19.3.1, react-dom@^19.3.1, react-redux@^9.3.1, react-router@^8.5.1, @reduxjs/toolkit@^2.14.0, validator@^13.15.35, zod@^4.6.7 (+3 more)

### Community 34 - "Community 34"
Cohesion: 0.31
Nodes (3): normalizeDescription(), CreateDialogInput, DialogSummary

### Community 35 - "Community 35"
Cohesion: 0.22
Nodes (8): DIALOG, DOCUMENT, NOW, PHOTO, PREPARED_DOCUMENT, PREPARED_PHOTO, STORED_MESSAGE, stream

### Community 36 - "Community 36"
Cohesion: 0.29
Nodes (6): env, node, rules, typescript/no-explicit-any, typescript/no-floating-promises, $schema

### Community 37 - "Community 37"
Cohesion: 0.33
Nodes (5): login(), profile, service, showPage(), user

### Community 38 - "Community 38"
Cohesion: 0.33
Nodes (5): collection, compilerOptions, deleteOutDir, $schema, sourceRoot

### Community 39 - "Community 39"
Cohesion: 0.27
Nodes (6): @eslint/js@^10.0.1, typescript@^6.0.2, @eslint/js, typescript, @eslint/js@^10.0.1, typescript@~6.0.2

### Community 41 - "Community 41"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 42 - "Community 42"
Cohesion: 0.33
Nodes (5): AUTH_LOGIN, AUTH_LOGOUT, AUTH_ME, AUTH_REGISTER, DIALOGS

### Community 43 - "Community 43"
Cohesion: 0.40
Nodes (4): dotenv@^18.0.9, prisma@^7.10.1, dotenv, prisma

### Community 45 - "Community 45"
Cohesion: 0.40
Nodes (5): scripts, build, dev, lint, preview

### Community 47 - "Community 47"
Cohesion: 0.67
Nodes (3): eslint@^10.14.0, eslint, eslint@^10.14.0

### Community 48 - "Community 48"
Cohesion: 0.67
Nodes (3): eslint-config-prettier@^10.1.8, eslint-config-prettier, eslint-config-prettier@^10.1.8

### Community 49 - "Community 49"
Cohesion: 0.67
Nodes (3): globals@^17.13.0, globals, globals@^17.13.0

## Knowledge Gaps
- **1 isolated node(s):** `RFC-5987`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 501 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **18 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@nestjs/common` connect `Community 25` to `Community 35`, `Community 4`, `Community 3`, `Community 6`, `Community 7`, `Community 5`, `Community 10`, `Community 12`, `Community 14`, `Community 16`, `Community 17`, `Community 18`, `Community 24`, `Community 26`, `Community 28`, `Community 31`?**
  _High betweenness centrality (0.229) - this node is a cross-community bridge._
- **What connects `RFC-5987` to the rest of the system?**
  _1 weakly-connected nodes found - possible missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.050628610261637785 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Community 1` to `Community 0`, `Community 33`, `Community 2`, `Community 8`, `Community 15`?**
  _High betweenness centrality (0.116) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.05053651782623745 - nodes in this community are weakly interconnected._
- **Why does `@nestjs/testing` connect `Community 26` to `Community 35`, `Community 4`, `Community 3`, `Community 6`, `Community 7`, `Community 5`, `Community 10`, `Community 12`, `Community 17`, `Community 18`, `Community 25`, `Community 28`?**
  _High betweenness centrality (0.056) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.05881188118811881 - nodes in this community are weakly interconnected._