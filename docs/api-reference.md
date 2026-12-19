# Conversa – API Reference

## 1. Overview

The Conversa backend exposes a REST API for authentication, user management, conversations, and messages.

Server-Sent Events (SSE) are used to deliver real-time conversation notifications.

### Base URL

```text
http://localhost:3001/api
```

The backend uses a global `/api` prefix.

### Authentication

Protected endpoints require a JWT access token:

```http
Authorization: Bearer <access_token>
```

The login endpoint returns a JWT token that should be included in subsequent authenticated requests.

### API Documentation

Swagger UI is available at:

```text
http://localhost:3001/api/docs
```

## 2. Authentication

### 2.1 Register

Creates a new user account.

**Endpoint**

```http
POST /api/auth/register
```

**Authentication:** Not required.

**Request Body**

```json
{
  "email": "user@example.com",
  "password": "P@ssw0rd!",
  "firstName": "Ali",
  "lastName": "Rezaei"
}
```

| Field | Type | Validation |
|---|---|---|
| `email` | string | Valid email, maximum 150 characters |
| `password` | string | 8–72 characters |
| `firstName` | string | Required, maximum 100 characters |
| `lastName` | string | Required, maximum 100 characters |

**Response**

```json
{
  "id": "user-uuid",
  "email": "user@example.com",
  "firstName": "Ali",
  "lastName": "Rezaei",
  "role": "USER"
}
```

**Possible Errors**

- `409 Conflict`: Email already exists.
- `400 Bad Request`: Invalid request data.

Passwords are hashed using bcrypt before persistence.

### 2.2 Login

Authenticates a user and returns a JWT access token.

**Endpoint**

```http
POST /api/auth/login
```

**Authentication:** Not required.

**Request Body**

```json
{
  "email": "user@example.com",
  "password": "P@ssw0rd!"
}
```

**Response**

```json
{
  "accessToken": "<jwt-token>",
  "tokenType": "Bearer",
  "expiresIn": "1d",
  "user": {
    "id": "user-uuid",
    "email": "user@example.com",
    "firstName": "Ali",
    "lastName": "Rezaei",
    "role": "USER"
  }
}
```

**Possible Errors**

- `401 Unauthorized`: Invalid credentials or inactive account.
- `400 Bad Request`: Invalid request data.

## 3. Users

All endpoints in this section require authentication.

### 3.1 Get Current User

Returns the authenticated user's information.

**Endpoint**

```http
GET /api/users/me
```

**Authentication:** Required.

### 3.2 Get All Users

Returns all registered users.

**Endpoint**

```http
GET /api/users
```

**Authentication:** Required.

**Authorization:** Admin only.

The result is ordered by creation date, newest first.

## 4. Conversations

All conversation endpoints require authentication.

Users can access only conversations that belong to their account.

### 4.1 Create Conversation

Creates a new conversation for the authenticated user.

**Endpoint**

```http
POST /api/conversations
```

**Request Body**

```json
{
  "title": "My first conversation"
}
```

The `title` field is optional. If omitted or blank, the conversation is created without a title.

Maximum title length: 200 characters.

### 4.2 List Conversations

Returns a paginated list of conversations belonging to the authenticated user.

**Endpoint**

```http
GET /api/conversations
```

**Query Parameters**

| Parameter | Type | Default | Constraints |
|---|---|---:|---|
| `page` | number | 1 | Minimum 1 |
| `limit` | number | 20 | 1–100 |

**Example**

```http
GET /api/conversations?page=1&limit=20
```

Conversations are ordered by `updatedAt` descending.

**Response Structure**

```json
{
  "items": [
    {
      "id": "conversation-uuid",
      "title": "My first conversation"
    }
  ],
  "meta": {
    "total": 1,
    "page": 1,
    "limit": 20,
    "totalPages": 1
  }
}
```

The example shows the main response structure. Actual conversation records also contain their entity fields.

### 4.3 Get Conversation Details

Returns a conversation owned by the authenticated user.

**Endpoint**

```http
GET /api/conversations/:id
```

**Path Parameters**

| Parameter | Description |
|---|---|
| `id` | Conversation UUID |

### 4.4 Update Conversation

Updates a conversation title.

**Endpoint**

```http
PATCH /api/conversations/:id
```

**Request Body**

```json
{
  "title": "Updated conversation title"
}
```

The title is required and must not be empty. Maximum length: 200 characters.

### 4.5 Delete Conversation

Deletes a conversation owned by the authenticated user.

**Endpoint**

```http
DELETE /api/conversations/:id
```

**Response**

```json
{
  "id": "conversation-uuid",
  "deleted": true
}
```

## 5. Messages

All message endpoints require authentication.

Messages are scoped to a conversation, and the backend verifies that the conversation belongs to the authenticated user.

### 5.1 Send Message

Creates a user message and its corresponding AI job.

**Endpoint**

```http
POST /api/conversations/:conversationId/messages
```

**Path Parameters**

| Parameter | Description |
|---|---|
| `conversationId` | Conversation UUID |

**Request Body**

```json
{
  "idempotencyKey": "a8a5c8f0-40c2-4d1d-9c21-92e1e9e70f42",
  "content": "Explain dependency injection in NestJS"
}
```

| Field | Type | Validation |
|---|---|---|
| `idempotencyKey` | string | Valid UUID |
| `content` | string | Required, non-empty after trimming |

**Successful Response**

For a newly created message, the response contains:

```json
{
  "message": {
    "id": "message-uuid",
    "conversationId": "conversation-uuid",
    "role": "USER",
    "content": "Explain dependency injection in NestJS"
  },
  "aiJob": {
    "id": "job-uuid",
    "messageId": "message-uuid",
    "status": "PENDING",
    "executionCount": 0
  }
}
```

The example omits additional entity fields.

**Idempotency Behavior**

The frontend generates one UUID per logical message submission.

The backend enforces uniqueness using:

```text
(conversationId, idempotencyKey)
```

When the same key and same content are submitted again, the existing message is returned rather than creating another message and AI job.

When the same key is reused with different content, the backend returns:

- `409 Conflict`

For an idempotent replay, the current implementation returns the existing message. It does not include the `aiJob` property in that replay response.

**Processing Behavior**

Message persistence and AI job creation occur within the same database transaction.

The API does not wait for AI response generation to finish.

The HTTP response uses NestJS's default POST status unless explicitly overridden. The implementation does not explicitly set `202 Accepted`.

**Possible Errors**

- `400 Bad Request`: Empty message content or invalid input.
- `404 Not Found`: Conversation does not exist or does not belong to the user.
- `409 Conflict`: Idempotency key reused with different content.

### 5.2 Get Conversation Messages

Returns paginated root messages and their associated replies.

**Endpoint**

```http
GET /api/conversations/:conversationId/messages
```

**Query Parameters**

| Parameter | Type | Default | Constraints |
|---|---|---:|---|
| `page` | number | 1 | Minimum 1 |
| `limit` | number | 50 | 1–100 |

**Example**

```http
GET /api/conversations/conversation-uuid/messages?page=1&limit=50
```

**Response Structure**

```json
{
  "items": [
    {
      "id": "user-message-uuid",
      "role": "USER",
      "content": "Hello",
      "replies": [
        {
          "id": "assistant-message-uuid",
          "role": "ASSISTANT",
          "content": "Hello! How can I help?"
        }
      ]
    }
  ],
  "meta": {
    "total": 1,
    "page": 1,
    "limit": 50,
    "totalPages": 1
  }
}
```

The example illustrates the response relationship. Actual records contain their entity fields.

**Ordering**

Root messages are ordered by:

1. `createdAt` ascending.
2. `id` ascending.

Replies are ordered using the same fields.

Only root messages are paginated. Their associated replies are loaded with each root message.

## 6. Conversation Events (SSE)

Provides a real-time event stream for a specific conversation.

**Endpoint**

```http
GET /api/conversations/:conversationId/events
```

**Authentication:** Required.

The request must include a valid JWT access token.

**Path Parameters**

| Parameter | Description |
|---|---|
| `conversationId` | Conversation UUID |

The backend verifies that the requested conversation belongs to the authenticated user before establishing the event stream.

### Connection

After a successful connection, the server emits an initial `connected` event containing the conversation ID.

**Example**

```text
event: connected
data: {"conversationId":"conversation-uuid"}
```

### Conversation Events

Subsequent events are scoped to the requested conversation.

The event payload uses the following structure:

```json
{
  "id": "event-uuid",
  "type": "message.created",
  "data": {
    "id": "message-uuid",
    "role": "ASSISTANT",
    "content": "Hello!"
  }
}
```

The `data` property contains the event-specific payload.

The event stream can notify the frontend about newly created conversation messages, including assistant responses and system-generated messages.

### Client Behavior

SSE is used as a notification mechanism rather than the primary source of conversation data.

When an event is received, the frontend can refresh or update the relevant conversation state.

If the connection is interrupted or an event is missed, the client can retrieve the latest persisted messages using:

```http
GET /api/conversations/:conversationId/messages
```

### Limitations

- Events are delivered through an in-memory event mechanism.
- Events are not persisted in the database.
- There is no event replay mechanism.
- Events missed during disconnection cannot be recovered from the SSE stream.
- The current implementation does not use a shared event broker for multiple API instances.

The database remains the source of truth for conversation state.

## 7. Error Handling

The API uses standard HTTP status codes to represent request outcomes.

| Status Code | Meaning |
|---|---|
| `400 Bad Request` | Invalid request data or validation failure |
| `401 Unauthorized` | Missing or invalid authentication credentials |
| `403 Forbidden` | Authenticated user does not have the required permission |
| `404 Not Found` | Requested resource does not exist or is not accessible |
| `409 Conflict` | Resource conflict, such as duplicate email or conflicting idempotency key |
| `500 Internal Server Error` | Unexpected server-side error |

Error responses follow NestJS exception handling behavior.

## 8. API Scope

The current backend exposes endpoints for:

- User registration and login.
- Current-user information and administrative user listing.
- Conversation creation, retrieval, update, deletion, and pagination.
- Message submission and paginated message history retrieval.
- Conversation-scoped real-time notifications through SSE.

AI job processing is managed internally by the background worker. There is no public API endpoint for manually claiming, retrying, or managing AI jobs in the current implementation.