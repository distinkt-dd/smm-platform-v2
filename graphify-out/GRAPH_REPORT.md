# Graph Report - smm-platform-v2  (2026-11-30)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 1097 nodes · 2515 edges · 56 communities (40 shown, 16 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 38 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `6bfa82bb`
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

## God Nodes (most connected - your core abstractions)
1. `@nestjs/common` - 51 edges
2. `PrismaService` - 32 edges
3. `TUserPublic` - 30 edges
4. `ProfilePage()` - 25 edges
5. `apiRequest()` - 23 edges
6. `@nestjs/testing` - 23 edges
7. `createAppStore()` - 21 edges
8. `useAppSelector` - 21 edges
9. `compilerOptions` - 20 edges
10. `EnvConfig` - 19 edges

## Surprising Connections (you probably didn't know these)
- `eslint@^10.14.0` --declares--> `eslint`  [EXTRACTED]
  frontend/package.json → backend/package.json
- `@types/node@^24.19.2` --declares--> `@types/node`  [EXTRACTED]
  frontend/package.json → backend/package.json
- `@eslint/js@^10.0.1` --declares--> `@eslint/js`  [EXTRACTED]
  frontend/package.json → backend/package.json
- `typescript@~6.0.2` --declares--> `typescript`  [EXTRACTED]
  frontend/package.json → backend/package.json
- `typescript-eslint@^8.72.1` --declares--> `typescript-eslint`  [EXTRACTED]
  frontend/package.json → backend/package.json

## Import Cycles
- None detected.

## Communities (56 total, 16 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.06
Nodes (68): login(), register(), createFact(), CreateFactRequest, deleteFact(), throwFactError(), updateFact(), UpdateFactRequest (+60 more)

### Community 1 - "Community 1"
Cohesion: 0.07
Nodes (47): ProfileRequestError, MainLayout(), useAppDispatch, useAppSelector, Button(), ButtonProps, ConfirmationDialog(), Props (+39 more)

### Community 2 - "Community 2"
Cohesion: 0.06
Nodes (19): @nestjs/passport@^12.0.0, TUserForRelation, TUserPrivate, TUserPublic, TUserResponse, AuthController, CREATED_USER, REGISTRATION (+11 more)

### Community 3 - "Community 3"
Cohesion: 0.05
Nodes (57): author, description, devDependencies, embedded-postgres@^18.6.0-beta.19, mailparser@^3.14.1, @nestjs/cli@^12.0.0, @nestjs/schematics@^12.0.0, @nestjs/testing@^12.0.1 (+49 more)

### Community 4 - "Community 4"
Cohesion: 0.05
Nodes (56): eslint@^10.14.0, @eslint/js@^10.0.1, @types/node@^24.0.0, typescript@^6.0.2, typescript-eslint@^8.72.1, eslint, @eslint/js, @types/node (+48 more)

### Community 5 - "Community 5"
Cohesion: 0.07
Nodes (17): toDto(), validatePayload(), toDto(), validatePayload(), ProfileDto, toDto(), VALID, validatePayload() (+9 more)

### Community 6 - "Community 6"
Cohesion: 0.08
Nodes (12): Service, CreateServiceDto, UpdateServiceDto, SERVICE_PUBLIC_SELECT, ServiceRepository, ServicesController, CREATE_DTO, request (+4 more)

### Community 7 - "Community 7"
Cohesion: 0.08
Nodes (12): ConfirmedFact, CreateFactDto, UpdateFactDto, FactsController, CREATE_DTO, FACT, request, FactsService (+4 more)

### Community 8 - "Community 8"
Cohesion: 0.08
Nodes (29): AppDispatch, createAppStore(), RootState, sessionMiddleware(), store, ProfilePage(), advanceSessionVersion(), setSessionExpiredHandler() (+21 more)

### Community 9 - "Community 9"
Cohesion: 0.11
Nodes (33): logout(), me(), credentialsSchema, AuthCredentials, AuthUser, LoginRequest, LoginResponse, MeResponse (+25 more)

### Community 10 - "Community 10"
Cohesion: 0.06
Nodes (36): dependencies, argon2@^0.45.1, class-transformer@^0.5.1, class-validator@^0.15.1, cookie-parser@^1.4.7, multer@^2.5.0, @nestjs/common@^12.0.1, @nestjs/config@^12.1.1 (+28 more)

### Community 11 - "Community 11"
Cohesion: 0.10
Nodes (15): AppModule, BACKEND_ROOT, cookieToken(), DATABASE_DIR, registerAndLogin(), BACKEND_ROOT, cookieToken(), DATABASE_DIR (+7 more)

### Community 12 - "Community 12"
Cohesion: 0.06
Nodes (32): VITE_API_URL, build, depends_on, environment, ports, args, context, condition (+24 more)

### Community 13 - "Community 13"
Cohesion: 0.07
Nodes (25): compilerOptions, rootDir, exclude, extends, include, compilerOptions, allowSyntheticDefaultImports, declaration (+17 more)

### Community 14 - "Community 14"
Cohesion: 0.15
Nodes (9): App(), HomePage(), AuthLayout(), NotFoundPage(), Props, ProtectedRoute(), show(), react-router (+1 more)

### Community 15 - "Community 15"
Cohesion: 0.17
Nodes (12): CREATED, CREATED_RESULT, MESSAGE, NOW, REPLAYED_RESULT, DIALOG_PUBLIC_SELECT, MESSAGE_PUBLIC_SELECT, CreatedDialog (+4 more)

### Community 16 - "Community 16"
Cohesion: 0.10
Nodes (19): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+11 more)

### Community 17 - "Community 17"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 18 - "Community 18"
Cohesion: 0.17
Nodes (5): EnvModule, AuthModule, HealthModule, PrismaModule, TokenModule

### Community 19 - "Community 19"
Cohesion: 0.16
Nodes (3): HealthController, PrismaService, createPrisma()

### Community 20 - "Community 20"
Cohesion: 0.22
Nodes (12): "users", users_email_key, "confirmed_facts", "master_profiles", master_profiles_user_id_key, "services", "dialogs", dialogs_user_id_client_id_key (+4 more)

### Community 21 - "Community 21"
Cohesion: 0.16
Nodes (5): EnvConfig, Env, envSchema, validEnv, @nestjs/config

### Community 22 - "Community 22"
Cohesion: 0.26
Nodes (4): TokenController, TokenService, TokenPayload, @nestjs/jwt

### Community 23 - "Community 23"
Cohesion: 0.25
Nodes (6): LoginForm(), LoginPage(), RegisterForm(), RegisterPage(), FormContainer(), FormContainerProps

### Community 24 - "Community 24"
Cohesion: 0.15
Nodes (13): scripts, build, format, lint, start, start:debug, start:dev, start:prod (+5 more)

### Community 25 - "Community 25"
Cohesion: 0.28
Nodes (5): CREATED_ROW, RELATION_USER, HealthStatus, @nestjs/common, @nestjs/testing

### Community 28 - "Community 28"
Cohesion: 0.22
Nodes (4): DIALOG_ID_PIPE, ChatModule, ChatService, createChatService()

### Community 29 - "Community 29"
Cohesion: 0.24
Nodes (4): allowedOrigins, corsOptions, CsrfGuard, @nestjs/core

### Community 31 - "Community 31"
Cohesion: 0.20
Nodes (10): dependencies, react@^19.3.1, react-dom@^19.3.1, react-redux@^9.3.1, react-router@^8.5.1, @reduxjs/toolkit@^2.14.0, validator@^13.15.35, zod@^4.6.7 (+2 more)

### Community 32 - "Community 32"
Cohesion: 0.31
Nodes (7): BACKEND_ROOT, bearer(), createProfileFor(), DATABASE_DIR, PROFILE_DATA, registerAndLogin(), userWithProfile()

### Community 33 - "Community 33"
Cohesion: 0.25
Nodes (6): DIALOG, DIALOG_SELECT, MESSAGE, MESSAGE_ORDER, MESSAGE_SELECT, NOW

### Community 34 - "Community 34"
Cohesion: 0.29
Nodes (6): env, node, rules, typescript/no-explicit-any, typescript/no-floating-promises, $schema

### Community 35 - "Community 35"
Cohesion: 0.29
Nodes (5): CREATED, DTO, MESSAGE, NOW, request

### Community 36 - "Community 36"
Cohesion: 0.33
Nodes (5): collection, compilerOptions, deleteOutDir, $schema, sourceRoot

### Community 38 - "Community 38"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 39 - "Community 39"
Cohesion: 0.33
Nodes (4): @tailwindcss/vite@^4.3.0, @vitejs/plugin-react@^6.1.2, @tailwindcss/vite, @vitejs/plugin-react

### Community 40 - "Community 40"
Cohesion: 0.40
Nodes (4): dotenv@^18.0.9, prisma@^7.10.1, dotenv, prisma

### Community 41 - "Community 41"
Cohesion: 0.67
Nodes (3): eslint-config-prettier@^10.1.8, eslint-config-prettier, eslint-config-prettier@^10.1.8

### Community 42 - "Community 42"
Cohesion: 0.67
Nodes (3): globals@^17.13.0, globals, globals@^17.13.0

### Community 43 - "Community 43"
Cohesion: 0.67
Nodes (3): oxlint@^1.58.0, oxlint, oxlint@^1.90.0

## Knowledge Gaps
- **16 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@nestjs/common` connect `Community 25` to `Community 32`, `Community 2`, `Community 3`, `Community 35`, `Community 5`, `Community 6`, `Community 7`, `Community 10`, `Community 11`, `Community 15`, `Community 18`, `Community 21`, `Community 22`, `Community 27`, `Community 28`, `Community 29`?**
  _High betweenness centrality (0.206) - this node is a cross-community bridge._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.06451612903225806 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Community 1` to `Community 4`, `Community 23`, `Community 14`, `Community 31`?**
  _High betweenness centrality (0.092) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.0698584763625414 - nodes in this community are weakly interconnected._
- **Why does `@nestjs/testing` connect `Community 25` to `Community 32`, `Community 33`, `Community 2`, `Community 35`, `Community 3`, `Community 5`, `Community 6`, `Community 7`, `Community 11`, `Community 15`, `Community 22`, `Community 27`?**
  _High betweenness centrality (0.072) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.05924920850293985 - nodes in this community are weakly interconnected._
- **Should `Community 3` be split into smaller, more focused modules?**
  _Cohesion score 0.047186932849364795 - nodes in this community are weakly interconnected._