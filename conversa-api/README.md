# Conversa API

Backend service for **Conversa**, a minimal AI-powered conversation platform.

Built with NestJS, TypeScript, TypeORM, and PostgreSQL. The API handles authentication, conversation and message management, and asynchronous AI job processing.

## Technology Stack

- **Node.js / TypeScript**
- **NestJS** – Backend application framework
- **PostgreSQL** – Relational database
- **TypeORM** – ORM and database migrations
- **JWT** – Authentication
- **Swagger** – API documentation
- **Server-Sent Events (SSE)** – Real-time conversation updates

## Project Structure

```text
src/
├── common/
├── database/
│   ├── migrations/
│   ├── scripts/
│   └── seeds/
└── modules/
    ├── ai-jobs/
    ├── ai-worker/
    ├── auth/
    ├── conversation-events/
    ├── conversations/
    ├── messages/
    └── users/
```

## Prerequisites

- Node.js and npm
- PostgreSQL
- Git

## Installation & Setup

Clone the repository and navigate to the backend directory:

```bash
cd conversa-api
```

Install dependencies:

```bash
npm install
```

Create a `.env` file in the project root using `.env.example` as a reference.

Configure the PostgreSQL connection, authentication settings, and AI service connection in the `.env` file.

### Environment Variables

| Variable | Description |
|---|---|
| `NODE_ENV` | Application environment |
| `PORT` | API server port |
| `DATABASE_HOST` | PostgreSQL host |
| `DATABASE_PORT` | PostgreSQL port |
| `DATABASE_USER` | Database username |
| `DATABASE_PASSWORD` | Database password |
| `DATABASE_NAME` | Application database name |
| `JWT_SECRET` | JWT signing secret |
| `ADMIN_EMAIL` | Initial administrator email |
| `ADMIN_PASSWORD` | Initial administrator password |
| `CORS_ORIGINS` | Allowed frontend origins, comma-separated |
| `AI_SERVICE_URL` | Base URL of the Conversa AI Service |
| `AI_SERVICE_TOKEN` | Authentication token used for API-to-AI-service communication |

**Security:** Never commit `.env` files or real credentials to version control. Use `.env.example` with placeholder values.

## Running the Application

### Production / Evaluation Setup

After configuring the `.env` file and ensuring PostgreSQL and the Conversa AI Service are available, execute:

```bash
npm run deploy
```

This command automates the deployment process:

1. Builds the NestJS application.
2. Creates the database if it does not already exist.
3. Runs pending database migrations.
4. Creates the initial administrator account.
5. Starts the application in production mode.

No manual database setup or migration commands are required when using this deployment workflow.

The API runs on the configured `PORT` (default: `3001`).

### Development Mode

To start the application in development mode:

```bash
npm run start:dev
```

### Other Available Commands

| Command | Description |
|---|---|
| `npm run build` | Build the application |
| `npm run start:dev` | Start in development mode |
| `npm run start:prod` | Start the production build |
| `npm run lint` | Run Oxlint |
| `npm run format` | Format TypeScript files |
| `npm run migration:show` | Show migration status |
| `npm run migration:run` | Run pending migrations |
| `npm run migration:revert` | Revert the last migration |

For additional migration details, see [MIGRATIONS.md](./MIGRATIONS.md).

## API Documentation

Swagger documentation is available at:

```text
http://localhost:3001/api/docs
```

The API uses the global `/api` prefix.

## Main Modules

| Module | Responsibility |
|---|---|
| Auth | User authentication |
| Users | User management |
| Conversations | Conversation management |
| Messages | Message creation and retrieval |
| AI Jobs | AI job lifecycle and status management |
| AI Worker | Background AI job processing |
| Conversation Events | Real-time conversation updates using SSE |

## Background Processing

AI responses are generated asynchronously.

When a user submits a message, the API persists the message and its corresponding AI job in a database transaction. The HTTP request does not wait for AI response generation.

The **AI Worker**, running within the API application, periodically claims pending jobs and processes them in the background.

Processing preserves sequential execution within each conversation while allowing jobs from different conversations to run concurrently.

For response generation, the worker communicates with the separate **Conversa AI Service** through an API-side client abstraction. The service URL and authentication token are configured using `AI_SERVICE_URL` and `AI_SERVICE_TOKEN`.

This separation keeps AI generation independent of the conversation and job management logic.

The current AI service uses a deterministic mock provider and does not require an external LLM provider.

After an AI response is persisted, the API publishes a conversation event through SSE so connected clients can receive updates.

## Database Migrations

Database schema changes are managed through TypeORM migrations.

Important guidelines:

- Review generated migrations before applying them.
- Commit migration files to version control.
- Do not use `synchronize: true` in production.
- Back up the database before potentially destructive migrations.

See [MIGRATIONS.md](./MIGRATIONS.md) for the complete migration workflow.

## License

Private project. All rights reserved.