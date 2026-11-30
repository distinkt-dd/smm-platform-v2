# Graph Report - smm-platform-v2  (2026-11-30)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 1182 nodes · 2734 edges · 66 communities (49 shown, 17 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 38 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `3390a1f7`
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

## God Nodes (most connected - your core abstractions)
1. `@nestjs/common` - 51 edges
2. `PrismaService` - 32 edges
3. `TUserPublic` - 30 edges
4. `apiRequest()` - 28 edges
5. `createAppStore()` - 24 edges
6. `ProfilePage()` - 23 edges
7. `@nestjs/testing` - 23 edges
8. `useAppSelector` - 23 edges
9. `ValidationError` - 22 edges
10. `useAppDispatch` - 21 edges

## Surprising Connections (you probably didn't know these)
- `createPrisma()` --calls--> `PrismaService`  [EXTRACTED]
  backend/test/chat-storage.e2e-spec.ts → backend/src/modules/prisma/prisma.service.ts
- `createStore()` --calls--> `createAppStore()`  [EXTRACTED]
  frontend/tests/chat-store.test.ts → frontend/src/app/store/index.ts
- `renderForm()` --calls--> `ProfileForm()`  [EXTRACTED]
  frontend/tests/profile-form.test.tsx → frontend/src/widgets/profile/ProfileForm.tsx
- `handleSubmit()` --calls--> `saveProfileThunk`  [EXTRACTED]
  frontend/src/widgets/profile/ProfileForm.tsx → frontend/src/entities/profile/model/thunks/profile-thunks.ts
- `eslint@^10.14.0` --declares--> `eslint`  [EXTRACTED]
  frontend/package.json → backend/package.json

## Import Cycles
- None detected.

## Communities (66 total, 17 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.07
Nodes (63): createFact(), CreateFactRequest, deleteFact(), throwFactError(), updateFact(), UpdateFactRequest, factMessages, factSchema (+55 more)

### Community 1 - "Community 1"
Cohesion: 0.07
Nodes (16): Service, HealthController, HealthStatus, CreateServiceDto, UpdateServiceDto, SERVICE_PUBLIC_SELECT, ServiceRepository, ServicesController (+8 more)

### Community 2 - "Community 2"
Cohesion: 0.07
Nodes (22): ChatController, CREATED, DTO, MESSAGE, NOW, request, ChatModule, ChatService (+14 more)

### Community 3 - "Community 3"
Cohesion: 0.05
Nodes (55): author, description, devDependencies, mailparser@^3.14.1, @nestjs/cli@^12.0.0, @nestjs/schematics@^12.0.0, @nestjs/testing@^12.0.1, oxlint-tsgolint@^7.0.2001 (+47 more)

### Community 4 - "Community 4"
Cohesion: 0.08
Nodes (39): addMessage(), createClientId(), createDialog(), listDialogs(), listMessages(), toBody(), chatMessages, messageSchema (+31 more)

### Community 5 - "Community 5"
Cohesion: 0.05
Nodes (54): eslint@^10.14.0, eslint-config-prettier@^10.1.8, @eslint/js@^10.0.1, @types/node@^24.0.0, typescript@^6.0.2, typescript-eslint@^8.72.1, eslint, eslint-config-prettier (+46 more)

### Community 6 - "Community 6"
Cohesion: 0.09
Nodes (12): ConfirmedFact, CreateFactDto, UpdateFactDto, FactsController, CREATE_DTO, FACT, request, FactsService (+4 more)

### Community 7 - "Community 7"
Cohesion: 0.10
Nodes (37): login(), logout(), me(), register(), credentialsSchema, AuthCredentials, AuthUser, LoginRequest (+29 more)

### Community 8 - "Community 8"
Cohesion: 0.09
Nodes (10): ProfileDto, toDto(), VALID, validatePayload(), FactsModule, ProfileController, ProfileService, ProfileRepository (+2 more)

### Community 9 - "Community 9"
Cohesion: 0.05
Nodes (38): dependencies, argon2@^0.45.1, class-transformer@^0.5.1, class-validator@^0.15.1, cookie-parser@^1.4.7, multer@^2.5.0, @nestjs/common@^12.0.1, @nestjs/config@^12.1.1 (+30 more)

### Community 10 - "Community 10"
Cohesion: 0.09
Nodes (18): embedded-postgres@^18.6.0-beta.19, supertest@^7.0.0, AppModule, BACKEND_ROOT, cookieToken(), DATABASE_DIR, registerAndLogin(), BACKEND_ROOT (+10 more)

### Community 11 - "Community 11"
Cohesion: 0.06
Nodes (32): VITE_API_URL, build, depends_on, environment, ports, args, context, condition (+24 more)

### Community 12 - "Community 12"
Cohesion: 0.07
Nodes (25): compilerOptions, rootDir, exclude, extends, include, compilerOptions, allowSyntheticDefaultImports, declaration (+17 more)

### Community 13 - "Community 13"
Cohesion: 0.14
Nodes (6): AppController, AppService, AuthModule, HealthModule, PrismaModule, ProfileModule

### Community 14 - "Community 14"
Cohesion: 0.16
Nodes (8): LoginForm(), LoginPage(), RegisterForm(), RegisterPage(), FormContainer(), FormContainerProps, AuthForm(), Field

### Community 15 - "Community 15"
Cohesion: 0.22
Nodes (15): ProfileRequestError, Textarea(), TextareaProps, EditServiceForm(), change(), submit(), Drafts, key() (+7 more)

### Community 16 - "Community 16"
Cohesion: 0.10
Nodes (19): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+11 more)

### Community 17 - "Community 17"
Cohesion: 0.16
Nodes (10): CREATED_ROW, RELATION_USER, DIALOG_PUBLIC_SELECT, MESSAGE_PUBLIC_SELECT, DIALOG, DIALOG_SELECT, MESSAGE, MESSAGE_ORDER (+2 more)

### Community 18 - "Community 18"
Cohesion: 0.14
Nodes (5): EnvModule, EnvConfig, Env, envSchema, validEnv

### Community 19 - "Community 19"
Cohesion: 0.25
Nodes (9): App(), ChatPage(), MainLayout(), useAppDispatch, useAppSelector, Logo(), Header(), items (+1 more)

### Community 20 - "Community 20"
Cohesion: 0.18
Nodes (13): createAppStore(), sessionMiddleware(), ProfilePage(), advanceSessionVersion(), setSessionExpiredHandler(), profile, setup(), login() (+5 more)

### Community 21 - "Community 21"
Cohesion: 0.18
Nodes (7): toDto(), validatePayload(), CreateMessageDto, toDto(), validatePayload(), class-transformer, class-validator

### Community 22 - "Community 22"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 23 - "Community 23"
Cohesion: 0.17
Nodes (6): @nestjs/passport@^12.0.0, AuthRepository, fromCookie(), JwtStrategy, TokenModule, @nestjs/passport

### Community 24 - "Community 24"
Cohesion: 0.22
Nodes (12): "users", users_email_key, "confirmed_facts", "master_profiles", master_profiles_user_id_key, "services", "dialogs", dialogs_user_id_client_id_key (+4 more)

### Community 25 - "Community 25"
Cohesion: 0.26
Nodes (4): TokenController, TokenService, TokenPayload, @nestjs/jwt

### Community 26 - "Community 26"
Cohesion: 0.18
Nodes (4): Props, ProtectedRoute(), show(), react-router

### Community 27 - "Community 27"
Cohesion: 0.23
Nodes (7): Button(), ButtonProps, ConfirmationDialog(), Props, ServicesList(), remove(), react

### Community 28 - "Community 28"
Cohesion: 0.27
Nodes (9): TUserForRelation, TUserPrivate, TUserPublic, TUserResponse, CREATED_USER, REGISTRATION, CREATED_USER, REGISTRATION (+1 more)

### Community 29 - "Community 29"
Cohesion: 0.15
Nodes (13): scripts, build, format, lint, start, start:debug, start:dev, start:prod (+5 more)

### Community 31 - "Community 31"
Cohesion: 0.23
Nodes (6): profile, profile, service, setup(), react-redux, @testing-library/react

### Community 32 - "Community 32"
Cohesion: 0.19
Nodes (8): Input(), InputProps, emptyValues, Field, ProfileForm(), handleSubmit(), ProfileValues, toValues()

### Community 35 - "Community 35"
Cohesion: 0.20
Nodes (3): AppDispatch, RootState, store

### Community 36 - "Community 36"
Cohesion: 0.20
Nodes (10): dependencies, react@^19.3.1, react-dom@^19.3.1, react-redux@^9.3.1, react-router@^8.5.1, @reduxjs/toolkit@^2.14.0, validator@^13.15.35, zod@^4.6.7 (+2 more)

### Community 37 - "Community 37"
Cohesion: 0.20
Nodes (5): renderForm(), user, values, profile, values

### Community 38 - "Community 38"
Cohesion: 0.40
Nodes (8): Drafts, FactValues, key(), readFactDrafts(), validValues(), writeFactDraft(), FactsList(), remove()

### Community 39 - "Community 39"
Cohesion: 0.20
Nodes (4): dialog, renderApp(), Route, user

### Community 40 - "Community 40"
Cohesion: 0.28
Nodes (3): allowedOrigins, corsOptions, CsrfGuard

### Community 41 - "Community 41"
Cohesion: 0.31
Nodes (7): BACKEND_ROOT, bearer(), createProfileFor(), DATABASE_DIR, PROFILE_DATA, registerAndLogin(), userWithProfile()

### Community 42 - "Community 42"
Cohesion: 0.22
Nodes (4): createStore(), dialog, first, second

### Community 45 - "Community 45"
Cohesion: 0.29
Nodes (6): env, node, rules, typescript/no-explicit-any, typescript/no-floating-promises, $schema

### Community 47 - "Community 47"
Cohesion: 0.29
Nodes (4): fact, profile, showPage(), user

### Community 48 - "Community 48"
Cohesion: 0.33
Nodes (5): collection, compilerOptions, deleteOutDir, $schema, sourceRoot

### Community 49 - "Community 49"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 50 - "Community 50"
Cohesion: 0.33
Nodes (4): @tailwindcss/vite@^4.3.0, @vitejs/plugin-react@^6.1.2, @tailwindcss/vite, @vitejs/plugin-react

### Community 51 - "Community 51"
Cohesion: 0.40
Nodes (4): dotenv@^18.0.9, prisma@^7.10.1, dotenv, prisma

### Community 52 - "Community 52"
Cohesion: 0.40
Nodes (5): scripts, build, dev, lint, preview

### Community 53 - "Community 53"
Cohesion: 0.67
Nodes (3): globals@^17.13.0, globals, globals@^17.13.0

### Community 54 - "Community 54"
Cohesion: 0.67
Nodes (3): oxlint@^1.58.0, oxlint, oxlint@^1.90.0

## Knowledge Gaps
- **17 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@nestjs/common` connect `Community 1` to `Community 2`, `Community 3`, `Community 6`, `Community 40`, `Community 9`, `Community 8`, `Community 10`, `Community 41`, `Community 13`, `Community 46`, `Community 17`, `Community 18`, `Community 23`, `Community 25`, `Community 28`?**
  _High betweenness centrality (0.194) - this node is a cross-community bridge._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.07030205827318899 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Community 27` to `Community 32`, `Community 35`, `Community 36`, `Community 5`, `Community 4`, `Community 38`, `Community 14`, `Community 15`, `Community 19`, `Community 26`?**
  _High betweenness centrality (0.121) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.06634615384615385 - nodes in this community are weakly interconnected._
- **Why does `@nestjs/testing` connect `Community 1` to `Community 2`, `Community 3`, `Community 6`, `Community 8`, `Community 41`, `Community 10`, `Community 13`, `Community 17`, `Community 25`, `Community 28`?**
  _High betweenness centrality (0.073) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.06545879602571596 - nodes in this community are weakly interconnected._
- **Should `Community 3` be split into smaller, more focused modules?**
  _Cohesion score 0.04935064935064935 - nodes in this community are weakly interconnected._