# Template Login API

Backend NestJS para um template de login com JWT em cookie `httpOnly`, Prisma e PostgreSQL.

## Stack

- Node.js 22
- NestJS
- Prisma 7
- PostgreSQL 16
- Docker Compose
- JWT com cookie `httpOnly`
- Bcrypt para hash de senha

## O Que Ja Existe

- Login em `POST /auth/login`
- Logout em `POST /auth/logout`
- Usuario autenticado em `GET /auth/me`
- CRUD de usuarios
- Rotas protegidas por padrao via `AuthGuard` global
- Rotas publicas marcadas com `@Public()`
- Validacao de DTOs com `class-validator`
- Tratamento padronizado de erros HTTP e Prisma
- Migrations do Prisma executadas ao subir o container da API

## Decisao Sobre Cadastro Publico

Este template ainda deixa em aberto se o cadastro sera publico ou restrito.

Hoje estao publicas:

- `POST /auth/login`
- `POST /users`

Todas as outras rotas exigem login.

## Variaveis De Ambiente

Crie o arquivo `.env` a partir do exemplo:

```bash
copy .env.example .env
```

No Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Exemplo para rodar com Docker:

```env
DATABASE_URL=postgresql://postgres:admin@postgres:5432/project?schema=public
SECRET_KEY=change-me-in-production
CLIENT_URL=http://localhost:5173
```

Exemplo para rodar a API localmente fora do Docker, usando o Postgres do compose:

```env
DATABASE_URL=postgresql://postgres:admin@localhost:5432/project?schema=public
SECRET_KEY=change-me-in-production
CLIENT_URL=http://localhost:5173
```

## Rodando Com Docker

Na pasta `api`, execute:

```bash
docker compose up -d --build
```

Esse comando sobe:

- `project_db`: PostgreSQL na porta `5432`
- `project_api`: API NestJS na porta `3000`

A API executa automaticamente:

```bash
npx prisma migrate deploy
npm run start:prod
```

Para ver o status:

```bash
docker compose ps
```

Para ver logs da API:

```bash
docker compose logs -f api
```

Para parar os containers:

```bash
docker compose down
```

Para parar e apagar tambem o volume do banco:

```bash
docker compose down -v
```

Use `down -v` com cuidado, porque isso apaga os dados do PostgreSQL.

## Rodando Localmente Sem Container Da API

Instale as dependencias:

```bash
npm install
```

Suba somente o banco pelo Docker:

```bash
docker compose up -d postgres
```

Configure o `.env` com `localhost`:

```env
DATABASE_URL=postgresql://postgres:admin@localhost:5432/project?schema=public
```

Gere o Prisma Client:

```bash
npm run prisma:generate
```

Rode as migrations em desenvolvimento:

```bash
npm run prisma:migrate
```

Suba a API em modo watch:

```bash
npm run start:dev
```

API:

```txt
http://localhost:3000
```

## Usuario De Teste

Durante o desenvolvimento foi criado um usuario:

```txt
email: teste@teste.com
senha: Senha@123
```

Se o banco for recriado com `docker compose down -v`, esse usuario sera apagado.

## Rotas

### Auth

```http
POST /auth/login
```

Body:

```json
{
  "email": "teste@teste.com",
  "password": "Senha@123"
}
```

Resposta:

```json
{
  "message": "Login successful"
}
```

O token e gravado em cookie `access_token`.

```http
POST /auth/logout
```

Requer login. Retorna `204 No Content`.

```http
GET /auth/me
```

Requer login. Retorna o usuario autenticado.

### Users

```http
POST /users
```

Publica hoje. Cria usuario.

```http
GET /users
```

Requer login. Lista usuarios.

```http
GET /users/:id
```

Requer login. Busca usuario por ID.

```http
PATCH /users/:id
```

Requer login. Atualiza usuario.

```http
DELETE /users/:id
```

Requer login. Remove usuario.

Regras:

- Usuario nao pode excluir ele mesmo.
- O sistema nao permite excluir o ultimo usuario cadastrado.

## Como Proteger Ou Liberar Rotas

Por padrao, todas as rotas sao protegidas pelo `AuthGuard` global registrado em:

```txt
src/app.module.ts
```

Para liberar uma rota sem login, use:

```ts
@Public()
```

Exemplo:

```ts
@Post('login')
@Public()
login() {}
```

Sem `@Public()`, a rota exige cookie valido.

## Comandos Uteis

```bash
npm run build
npm run lint
npm run test
npm run test:e2e
npm run prisma:generate
npm run prisma:migrate
npm run prisma:deploy
```

## Status HTTP Padronizados

- `400 Bad Request`: dados invalidos ou regra de negocio invalida
- `401 Unauthorized`: sem login, token invalido ou credenciais invalidas
- `403 Forbidden`: usuario autenticado sem permissao para a acao
- `404 Not Found`: recurso inexistente
- `409 Conflict`: conflito, como e-mail duplicado
- `500 Internal Server Error`: erro inesperado
