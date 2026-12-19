# Conversa – System Architecture

## 1. Overview

Conversa is a minimal AI-powered conversation platform that allows authenticated users to create conversations, exchange messages, and receive AI-generated responses asynchronously.

The system consists of three independently runnable applications:

- **Frontend:** A Next.js application responsible for the user interface and interaction.
- **Backend API:** A NestJS application responsible for authentication, business logic, data persistence, and background job processing.
- **AI Service:** A separate NestJS application responsible for generating AI responses.

PostgreSQL is used as the persistent data store. The backend processes AI requests asynchronously through a background worker, keeping AI response generation independent of HTTP request handling.

The current implementation uses a deterministic Mock AI Service. It simulates AI response generation without requiring an external LLM provider.

## 2. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js, React, TypeScript |
| Backend API | NestJS, TypeScript |
| AI Service | NestJS, TypeScript |
| Database | PostgreSQL |
| ORM | TypeORM |
| Authentication | JWT |
| API Documentation | Swagger / OpenAPI |
| Real-time Communication | Server-Sent Events (SSE) |
| Background Processing | NestJS Background Worker |
| AI Integration | HTTP-based AI Service Client |

## 3. High-Level Architecture

Conversa consists of three application processes and a shared persistent database.

### Frontend Application

The frontend is responsible for:

- User authentication.
- Creating and listing conversations.
- Loading conversation messages.
- Sending user messages.
- Displaying user and assistant messages.
- Receiving conversation events through SSE.
- Updating the conversation UI based on backend events.

The frontend is implemented using Next.js App Router and communicates with the Backend API through HTTP requests and SSE connections.

### Backend API

The backend provides REST endpoints for authentication, users, conversations, and messages.

Its responsibilities include:

- Authenticating users and enforcing access control.
- Validating incoming requests.
- Persisting conversations and messages.
- Creating AI jobs for user messages.
- Managing AI job lifecycle, retries, and recovery.
- Hosting the background AI Worker.
- Communicating with the separate AI Service.
- Exposing conversation events through SSE.

The Backend API is also responsible for coordinating the conversation workflow and maintaining consistency between messages and their associated AI jobs.

### PostgreSQL Database

PostgreSQL is the persistent storage layer and the source of truth for conversations, messages, users, and AI jobs.

All important conversation and processing state is stored in the database rather than relying on frontend memory or real-time connections.

### AI Worker

The AI Worker runs inside the Backend API process. It is responsible for processing AI jobs asynchronously.

Its responsibilities include:

- Periodically polling for eligible jobs.
- Claiming jobs for processing.
- Preventing earlier unfinished jobs from being bypassed within the same conversation.
- Loading the relevant conversation history.
- Calling the AI Service through the AI Service Client.
- Persisting assistant responses.
- Updating job execution status.
- Recovering stale jobs and handling retry attempts.

Jobs belonging to the same conversation are processed sequentially. Jobs from different conversations can be processed concurrently, subject to the worker's concurrency limit.

### AI Service

The AI Service is a separate NestJS application that provides an isolated boundary for AI response generation.

The Backend API communicates with it through an HTTP-based client. This separation keeps AI-specific processing independent of the conversation and persistence logic.

The current implementation uses a deterministic Mock AI Service that supports response-generation scenarios without depending on external LLM credentials.

## 4. Backend Module Structure

The backend follows a modular NestJS structure.

| Module | Responsibility |
|---|---|
| `auth` | Login, JWT authentication, and authorization guards |
| `users` | User entity and user-related operations |
| `conversations` | Conversation creation, listing, retrieval, and updates |
| `messages` | Message creation and message history retrieval |
| `ai-jobs` | AI job persistence, claiming, lifecycle management, and recovery |
| `ai-worker` | Background job polling and execution |
| `ai-service` | Client responsible for communicating with the separate AI Service |
| `conversation-events` | Conversation-scoped SSE event delivery |
| `database` | TypeORM configuration, migrations, database scripts, and seeds |

Shared components such as base entities, user decorators, and user interfaces are located under `common`.

## 5. Frontend Module Structure

The frontend separates UI components from API communication and application logic.

| Directory | Responsibility |
|---|---|
| `app` | Next.js application routes and layouts |
| `components/auth` | Authentication-related UI components |
| `components/chat` | Chat interface, message rendering, and message composer |
| `components/sidebar` | Conversation navigation |
| `components/common` | Shared UI components |
| `lib/api` | HTTP client and API types |
| `lib/auth` | Authentication context, API, and token storage |
| `lib/conversations` | Conversation API operations |
| `lib/messages` | Message API operations |
| `lib/hooks` | Conversation, message, and event hooks |
| `lib/sse` | SSE client and event types |
| `lib/types` | Frontend domain types |
| `lib/utils` | Shared utilities |

## 6. Message Processing Workflow

Message processing is asynchronous and consists of the following steps:

1. The authenticated user sends a message from the frontend.
2. The Backend API authenticates the request and validates its input.
3. The backend persists the user message and its corresponding AI job within a single database transaction.
4. The API returns the message submission result without waiting for AI generation to finish.
5. The AI Worker periodically checks for eligible jobs and claims them for processing.
6. The worker loads the conversation history relevant to the job, up to and including its associated user message.
7. The worker sends the request to the separate AI Service through the AI Service Client.
8. The AI Service generates a response and returns it to the backend.
9. The backend persists the assistant response and marks the corresponding job as completed within a database transaction.
10. After the transaction succeeds, a conversation event is published through SSE.
11. The frontend receives the event and refreshes or updates the conversation state.

If AI response generation fails, the job follows the retry policy. If a job remains in the processing state beyond the configured timeout, the worker can recover it for another attempt.

## 7. Conversation History and Ordering

Each AI job is associated with a specific user message.

When processing a job, the worker builds the conversation history up to and including that message. This prevents later user messages from accidentally appearing in the context of an earlier job.

Messages are ordered using their creation timestamp and ID as a deterministic tie-breaker.

Job execution follows two rules:

- **Within the same conversation:** Jobs are processed sequentially to preserve conversation context and message ordering.
- **Across different conversations:** Jobs can be processed concurrently, subject to the worker's configured concurrency limit.

The worker also checks for earlier unfinished jobs before claiming a job, preventing later messages from being processed ahead of earlier messages in the same conversation.

## 8. Job Lifecycle, Retry, and Recovery

AI jobs are persisted in PostgreSQL and have an explicit lifecycle.

The worker claims eligible jobs and updates their execution state before processing them. This allows the system to distinguish pending, processing, completed, and failed jobs.

The current implementation includes:

- A maximum of three execution attempts.
- Retry delays with exponential backoff.
- Recovery of jobs that remain in the processing state beyond the configured timeout.
- A final system message when a job cannot be completed after its allowed attempts.

Job state changes and their related message persistence operations are handled transactionally where required.

## 9. Real-time Communication

Conversa uses Server-Sent Events (SSE) for backend-to-frontend notifications.

Events are scoped to individual conversations, and access to a conversation is checked before establishing the event stream.

SSE is used as a notification mechanism, not as the primary data transport or persistence mechanism.

The database remains the source of truth. If a client disconnects or misses an event, it can retrieve the latest conversation state through the regular HTTP API.

Events are published after the corresponding database transaction succeeds, so clients are not notified about changes that have not been committed.

## 10. Data Model

The core domain entities are:

- **User:** Represents an authenticated application user.
- **Conversation:** Represents a conversation owned by a user.
- **Message:** Stores user, assistant, and system messages.
- **AIJob:** Represents an asynchronous AI execution request associated with a user message.

Each user message requiring AI processing has a corresponding AI job.

Assistant responses are stored as messages. Their creation and the completion of the corresponding AI job are handled as part of the same transaction.

## 11. Deployment and Runtime Model

The frontend, Backend API, and AI Service are separate applications and can be built and run independently.

The default development ports are:

| Application | Port |
|---|---:|
| Frontend | `3000` |
| Backend API | `3001` |
| AI Service | `3002` |

The Backend API currently hosts both HTTP API handling and background job processing within the same NestJS process.

The AI Service runs as a separate process and is accessed by the backend through its configured service endpoint.

PostgreSQL is an external dependency required by the backend.

The current architecture is primarily intended for a minimal single-instance deployment. Although job claiming and state transitions use database-level coordination, running multiple backend instances or extracting the worker into a separate independently deployed process would require additional operational coordination and validation.

## 12. Current Scope and Limitations

The current implementation focuses on the core conversation lifecycle:

- Authentication and user management.
- Conversation and message management.
- Asynchronous AI job processing.
- Conversation history handling and deterministic ordering.
- Duplicate message submission protection.
- Concurrent processing across different conversations.
- Retry and stale job recovery.
- Conversation-scoped SSE notifications.
- A separate AI Service with deterministic response simulation.

The following capabilities are outside the current implementation scope:

- Integration with an external LLM provider.
- Distributed worker deployment and independent worker scaling.
- Token-by-token response streaming.
- Production-grade distributed event delivery guarantees.

These capabilities can be introduced later without requiring the frontend to own AI processing or changing the fundamental separation between the Backend API and AI Service.