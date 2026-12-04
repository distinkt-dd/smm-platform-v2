# Graph Report - smm-platform-v2  (2026-12-04)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 1605 nodes · 3817 edges · 81 communities (60 shown, 21 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 93 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `43dbbc1e`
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

## God Nodes (most connected - your core abstractions)
1. `@nestjs/common` - 71 edges
2. `TUserPublic` - 44 edges
3. `PrismaService` - 40 edges
4. `apiRequest()` - 39 edges
5. `@nestjs/testing` - 29 edges
6. `EnvConfig` - 28 edges
7. `requireResponse()` - 28 edges
8. `ProfilePage()` - 26 edges
9. `Button()` - 26 edges
10. `createAppStore()` - 25 edges

## Surprising Connections (you probably didn't know these)
- `createStore()` --calls--> `createAppStore()`  [EXTRACTED]
  frontend/tests/chat-store.test.ts → frontend/src/app/store/index.ts
- `renderForm()` --calls--> `ProfileForm()`  [EXTRACTED]
  frontend/tests/profile-form.test.tsx → frontend/src/widgets/profile/ProfileForm.tsx
- `eslint-config-prettier@^10.1.8` --declares--> `eslint-config-prettier`  [EXTRACTED]
  frontend/package.json → backend/package.json
- `globals@^17.13.0` --declares--> `globals`  [EXTRACTED]
  frontend/package.json → backend/package.json
- `typescript@~6.0.2` --declares--> `typescript`  [EXTRACTED]
  frontend/package.json → backend/package.json

## Import Cycles
- None detected.

## Communities (81 total, 21 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.05
Nodes (81): attachmentPathById(), attachmentUrl(), createClientId(), createDialog(), deleteDialog(), listDialogs(), listMessages(), sendMessage() (+73 more)

### Community 1 - "Community 1"
Cohesion: 0.05
Nodes (55): author, description, devDependencies, mailparser@^3.14.1, @nestjs/cli@^12.0.0, @nestjs/schematics@^12.0.0, @nestjs/testing@^12.0.1, oxlint-tsgolint@^7.0.2001 (+47 more)

### Community 2 - "Community 2"
Cohesion: 0.08
Nodes (12): Service, CreateServiceDto, UpdateServiceDto, SERVICE_PUBLIC_SELECT, ServiceRepository, ServicesController, CREATE_DTO, request (+4 more)

### Community 3 - "Community 3"
Cohesion: 0.08
Nodes (30): AppDispatch, createAppStore(), RootState, sessionMiddleware(), ProfilePage(), advanceSessionVersion(), setSessionExpiredHandler(), fact (+22 more)

### Community 4 - "Community 4"
Cohesion: 0.06
Nodes (19): completion, POLZA_REQUEST_BYTES, POLZA_TIMEOUT_MS, PolzaClient, PolzaPart, readCompletion(), brief, photo (+11 more)

### Community 5 - "Community 5"
Cohesion: 0.05
Nodes (51): eslint@^10.14.0, eslint-config-prettier@^10.1.8, globals@^17.13.0, @types/node@^24.0.0, typescript@^6.0.2, eslint, eslint-config-prettier, globals (+43 more)

### Community 6 - "Community 6"
Cohesion: 0.09
Nodes (12): ConfirmedFact, CreateFactDto, UpdateFactDto, FactsController, CREATE_DTO, FACT, request, FactsService (+4 more)

### Community 7 - "Community 7"
Cohesion: 0.07
Nodes (11): TUserForRelation, TUserPrivate, TUserPublic, TUserResponse, AuthController, CREATED_USER, REGISTRATION, AuthService (+3 more)

### Community 8 - "Community 8"
Cohesion: 0.10
Nodes (6): SocialController, vkUser(), invalid(), SocialService, VkFailure, VkProvider

### Community 9 - "Community 9"
Cohesion: 0.11
Nodes (33): logout(), me(), credentialsSchema, AuthCredentials, AuthUser, LoginRequest, LoginResponse, MeResponse (+25 more)

### Community 10 - "Community 10"
Cohesion: 0.08
Nodes (27): embedded-postgres@^18.6.0-beta.19, supertest@^7.0.0, AppModule, BACKEND_ROOT, cookieToken(), DATABASE_DIR, registerAndLogin(), DATABASE_DIR (+19 more)

### Community 11 - "Community 11"
Cohesion: 0.09
Nodes (8): ProfileDto, FactsModule, ProfileController, ProfileModule, ProfileService, ProfileRepository, ServicesModule, ProfilePublic

### Community 12 - "Community 12"
Cohesion: 0.12
Nodes (32): CreateFactRequest, deleteFact(), UpdateFactRequest, getProfile(), saveProfile(), toProfileFieldErrors(), profileSchema, ConfirmedFact (+24 more)

### Community 13 - "Community 13"
Cohesion: 0.05
Nodes (40): VITE_API_URL, build, depends_on, environment, ports, volumes, args, context (+32 more)

### Community 14 - "Community 14"
Cohesion: 0.08
Nodes (24): DIALOG, DOCUMENT, NOW, PHOTO, PREPARED_DOCUMENT, PREPARED_PHOTO, STORED_MESSAGE, stream (+16 more)

### Community 15 - "Community 15"
Cohesion: 0.06
Nodes (36): dependencies, class-transformer@^0.5.1, class-validator@^0.15.1, cookie-parser@^1.4.7, multer@^2.5.0, @nestjs/common@^12.0.1, @nestjs/config@^12.1.1, @nestjs/jwt@^12.0.3 (+28 more)

### Community 16 - "Community 16"
Cohesion: 0.14
Nodes (23): login(), register(), createFact(), throwFactError(), updateFact(), factMessages, factSchema, createService() (+15 more)

### Community 17 - "Community 17"
Cohesion: 0.12
Nodes (13): App(), ChatPage(), AuthLayout(), MainLayout(), NotFoundPage(), Logo(), Props, ProtectedRoute() (+5 more)

### Community 18 - "Community 18"
Cohesion: 0.10
Nodes (24): "users", users_email_key, "confirmed_facts", "master_profiles", master_profiles_user_id_key, "services", "dialogs", dialogs_user_id_client_id_key (+16 more)

### Community 19 - "Community 19"
Cohesion: 0.07
Nodes (3): DialogFormState, PostGenerationForm(), Props

### Community 20 - "Community 20"
Cohesion: 0.15
Nodes (14): ATTACHMENT_LIMITS, attachmentKindOf(), classifyAttachment(), normalizeFileName(), PHOTO_MIME_TYPES, safeExtension(), storageKeyFor(), toChatMessage() (+6 more)

### Community 21 - "Community 21"
Cohesion: 0.09
Nodes (9): HealthController, PrismaService, BACKEND_ROOT, createPrisma(), DATABASE_DIR, DIALOG_BODY, listFiles(), PNG (+1 more)

### Community 22 - "Community 22"
Cohesion: 0.07
Nodes (25): compilerOptions, rootDir, exclude, extends, include, compilerOptions, allowSyntheticDefaultImports, declaration (+17 more)

### Community 23 - "Community 23"
Cohesion: 0.10
Nodes (10): EnvModule, Env, envSchema, validEnv, AuthModule, HealthModule, PostsModule, PrismaModule (+2 more)

### Community 24 - "Community 24"
Cohesion: 0.12
Nodes (3): ChatController, toUpload(), normalizeDescription()

### Community 25 - "Community 25"
Cohesion: 0.13
Nodes (5): AttachmentsService, ChatService, AttachmentDownload, StorageService, createServices()

### Community 26 - "Community 26"
Cohesion: 0.11
Nodes (5): DIALOG_ID_PIPE, MESSAGE_FILES_INTERCEPTOR, UploadedFile, CreateDialogDto, UpdateDialogDto

### Community 27 - "Community 27"
Cohesion: 0.14
Nodes (13): store, Input(), InputProps, Textarea(), TextareaProps, DialogFormModal(), DialogFormModalProps, emptyValues (+5 more)

### Community 28 - "Community 28"
Cohesion: 0.17
Nodes (9): argon2@^0.45.1, CREATED_USER, REGISTRATION, TokenController, TokenService, TokenPayload, argon2, @nestjs/jwt (+1 more)

### Community 29 - "Community 29"
Cohesion: 0.20
Nodes (6): CREATED_ROW, RELATION_USER, JwtStrategy, readCookie(), HealthStatus, @nestjs/common

### Community 30 - "Community 30"
Cohesion: 0.16
Nodes (13): toDto(), validatePayload(), toDto(), VALID, validatePayload(), toDto(), validatePayload(), toDto() (+5 more)

### Community 31 - "Community 31"
Cohesion: 0.10
Nodes (9): ATTACHMENT_ID_PIPE, AttachmentsController, contentDisposition(), CREATE_DIALOG_DTO, DIALOG, MESSAGE, NOW, request (+1 more)

### Community 32 - "Community 32"
Cohesion: 0.22
Nodes (11): Button(), ButtonProps, ConfirmationDialog(), Props, Drafts, FactValues, key(), readFactDrafts() (+3 more)

### Community 33 - "Community 33"
Cohesion: 0.10
Nodes (19): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+11 more)

### Community 34 - "Community 34"
Cohesion: 0.19
Nodes (8): LoginForm(), LoginPage(), RegisterForm(), RegisterPage(), FormContainer(), FormContainerProps, AuthForm(), Field

### Community 36 - "Community 36"
Cohesion: 0.22
Nodes (3): PostsService, PostsRepository, PostSummary

### Community 37 - "Community 37"
Cohesion: 0.18
Nodes (10): DRAFT, NOW, request, APPROVED, DRAFT, NOW, POST_PUBLIC_SELECT, CreatePostInput (+2 more)

### Community 38 - "Community 38"
Cohesion: 0.40
Nodes (12): ProfileRequestError, useAppDispatch, useAppSelector, EditServiceForm(), Drafts, key(), readServiceDrafts(), ServiceValues (+4 more)

### Community 39 - "Community 39"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 40 - "Community 40"
Cohesion: 0.16
Nodes (7): @nestjs/core@^12.0.1, corsOptions, isAllowedOrigin(), localOrigins, CsrfGuard, POST_ID_PIPE, @nestjs/core

### Community 41 - "Community 41"
Cohesion: 0.30
Nodes (11): captureVkCallback(), getVkConnection(), startVkConnection(), takeVkCallback(), updateVkConnection(), VkCallback, VkConnectionStatus, errorMessage() (+3 more)

### Community 42 - "Community 42"
Cohesion: 0.21
Nodes (6): AuthenticatedRequest, ConfirmVkDto, SocialModule, VkRequestUser, VkCredentials, VkGrant

### Community 43 - "Community 43"
Cohesion: 0.14
Nodes (7): dialog, first, renderApp(), Route, second, secondDialog, user

### Community 44 - "Community 44"
Cohesion: 0.15
Nodes (13): scripts, build, format, lint, start, start:debug, start:dev, start:prod (+5 more)

### Community 45 - "Community 45"
Cohesion: 0.17
Nodes (8): BACKEND_ROOT, cookieToken(), DATABASE_DIR, DIALOG_BODY, PDF, PNG, registerAndLogin(), UPLOAD_DIR

### Community 48 - "Community 48"
Cohesion: 0.22
Nodes (4): CreatePostDto, toDto(), VALID, validatePayload()

### Community 49 - "Community 49"
Cohesion: 0.20
Nodes (10): dependencies, react@^19.3.1, react-dom@^19.3.1, react-redux@^9.3.1, react-router@^8.5.1, @reduxjs/toolkit@^2.14.0, validator@^13.15.35, zod@^4.6.7 (+2 more)

### Community 50 - "Community 50"
Cohesion: 0.25
Nodes (7): collection, compilerOptions, assets, deleteOutDir, watchAssets, $schema, sourceRoot

### Community 51 - "Community 51"
Cohesion: 0.29
Nodes (6): env, node, rules, typescript/no-explicit-any, typescript/no-floating-promises, $schema

### Community 52 - "Community 52"
Cohesion: 0.38
Nodes (5): fieldByMessage, fieldByNormalizedMessage, normalize(), ProfileField, profileMessages

### Community 53 - "Community 53"
Cohesion: 0.29
Nodes (5): ApiNetworkError, ApiRequestBody, ApiRequestOptions, getErrorMessages(), JsonValue

### Community 56 - "Community 56"
Cohesion: 0.33
Nodes (4): APPROVED, DRAFT, NOW, POST_SELECT

### Community 57 - "Community 57"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 58 - "Community 58"
Cohesion: 0.33
Nodes (4): @tailwindcss/vite@^4.3.0, @vitejs/plugin-react@^6.1.2, @tailwindcss/vite, @vitejs/plugin-react

### Community 59 - "Community 59"
Cohesion: 0.40
Nodes (4): dotenv@^18.0.9, prisma@^7.10.1, dotenv, prisma

### Community 61 - "Community 61"
Cohesion: 0.40
Nodes (5): scripts, build, dev, lint, preview

### Community 62 - "Community 62"
Cohesion: 0.67
Nodes (3): toDto(), VALID, validatePayload()

### Community 63 - "Community 63"
Cohesion: 0.67
Nodes (3): @eslint/js@^10.0.1, @eslint/js, @eslint/js@^10.0.1

### Community 64 - "Community 64"
Cohesion: 0.67
Nodes (3): oxlint@^1.58.0, oxlint, oxlint@^1.90.0

### Community 65 - "Community 65"
Cohesion: 0.67
Nodes (3): typescript-eslint@^8.72.1, typescript-eslint, typescript-eslint@^8.72.1

## Knowledge Gaps
- **1 isolated node(s):** `RFC-5987`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 586 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **21 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@nestjs/common` connect `Community 29` to `Community 1`, `Community 2`, `Community 4`, `Community 6`, `Community 7`, `Community 10`, `Community 11`, `Community 14`, `Community 15`, `Community 20`, `Community 23`, `Community 26`, `Community 28`, `Community 31`, `Community 37`, `Community 40`, `Community 42`, `Community 45`, `Community 46`?**
  _High betweenness centrality (0.220) - this node is a cross-community bridge._
- **What connects `RFC-5987` to the rest of the system?**
  _1 weakly-connected nodes found - possible missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.05128205128205128 - nodes in this community are weakly interconnected._
- **Why does `TUserPublic` connect `Community 7` to `Community 2`, `Community 35`, `Community 4`, `Community 37`, `Community 6`, `Community 40`, `Community 42`, `Community 11`, `Community 24`, `Community 26`, `Community 28`, `Community 29`, `Community 31`?**
  _High betweenness centrality (0.087) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.04935064935064935 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Community 27` to `Community 32`, `Community 0`, `Community 34`, `Community 5`, `Community 38`, `Community 41`, `Community 49`, `Community 17`, `Community 19`?**
  _High betweenness centrality (0.062) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.08013468013468013 - nodes in this community are weakly interconnected._