# Conversa – Documentation

Welcome to the Conversa technical documentation.

This documentation describes the system architecture, implementation decisions, API contracts, message processing workflow, and known limitations of Conversa.

## Documentation Index

| Document | Description |
|---|---|
| [Architecture Diagram](./architecture.excalidraw) | Editable system architecture diagram created with Excalidraw. |
| [Architecture](./architecture.md) | System overview, technology stack, service responsibilities, application structure, and message processing workflow. |
| [Design Decisions](./design-decisions.md) | Key engineering decisions, concurrency handling, message ordering, idempotency, job lifecycle, retry, and recovery strategies. |
| [API Reference](./api-reference.md) | REST API endpoints, authentication, request validation, pagination, and Server-Sent Events (SSE). |
| [Known Limitations](./known-limitations.md) | Current implementation limitations, trade-offs, and potential production improvements. |

## Getting Started

For a better understanding of the system, read the documents in this order:

1. [System Architecture](./architecture.md)
2. [Architecture Diagram](./architecture.excalidraw)
3. [Design Decisions](./design-decisions.md)
4. [API Reference](./api-reference.md)
5. [Known Limitations](./known-limitations.md)

To run the application, follow the setup instructions in the individual service documentation.

## Project Structure

```text
Conversa/
├── conversa-web/
│   ├── app/
│   ├── components/
│   ├── lib/
│   ├── .env.example
│   └── README.md
│
├── conversa-api/
│   ├── src/
│   ├── .env.example
│   ├── MIGRATIONS.md
│   └── README.md
│
├── conversa-ai/
│   ├── src/
│   ├── .env.example
│   └── README.md
│
├── docs/
│   ├── README.md
│   ├── architecture.excalidraw
│   ├── architecture.md
│   ├── design-decisions.md
│   ├── api-reference.md
│   └── known-limitations.md
│
├── .gitattributes
└── .gitignore
```

## Services and Default Ports

Conversa consists of three independently running applications:

| Service | Technology | Default Port |
|---|---|---:|
| Frontend | Next.js, React, TypeScript | 3000 |
| Backend API | NestJS, TypeScript | 3001 |
| AI Service | NestJS, TypeScript | 3002 |

PostgreSQL is used as the primary database.

## Related Documentation

- Backend setup and execution: [Backend README](../conversa-api/README.md)
- Frontend setup and execution: [Frontend README](../conversa-web/README.md)
- AI service setup and execution: [AI Service README](../conversa-ai/README.md)
- Backend environment variables: [Backend Environment Example](../conversa-api/.env.example)
- Frontend environment variables: [Frontend Environment Example](../conversa-web/.env.example)
- AI service environment variables: [AI Service Environment Example](../conversa-ai/.env.example)

## Implementation Scope

Conversa is a minimal AI conversation platform designed to demonstrate core backend engineering and system design concepts.

The implementation includes:

- User authentication and management.
- Conversation and message management.
- Asynchronous AI job processing.
- Conversation history management.
- Idempotent message submission.
- Deterministic message ordering.
- Concurrent processing across different conversations.
- Sequential processing within the same conversation.
- Retry handling and stale job recovery.
- Real-time updates through Server-Sent Events (SSE).
- A separate AI service with deterministic response simulation.

The project prioritizes correctness of the core conversation workflow, consistency, fault handling, and separation of responsibilities over production-scale infrastructure.

For implementation details and architectural trade-offs, refer to the [Design Decisions](./design-decisions.md) document.