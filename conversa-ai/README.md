# Conversa AI Service

The Conversa AI Service is a standalone NestJS application responsible for generating AI responses.

It provides a separate service boundary between the backend API and the AI generation implementation. The current implementation uses a deterministic Mock AI provider, so no external LLM credentials are required.

## 1. Responsibilities

The AI service is responsible for:

- Receiving AI response generation requests from the backend API.
- Processing the supplied conversation history.
- Generating deterministic mock responses.
- Simulating different processing outcomes for development and testing.
- Returning the generated response to the API.

The service does not manage users, conversations, messages, or AI jobs. These responsibilities belong to the backend API.

## 2. Technology Stack

| Component | Technology |
|---|---|
| Runtime | Node.js |
| Framework | NestJS |
| Language | TypeScript |
| Validation | class-validator / class-transformer |
| AI Provider | Mock AI implementation |

## 3. Architecture

The AI service runs independently from the backend API.

The backend API communicates with this service through an HTTP client abstraction. The background worker, which runs within the API application, delegates AI generation to the service rather than implementing provider-specific logic itself.

Communication between the API and AI service is authenticated using a shared service token configured through environment variables.

This separation allows the mock implementation to be replaced with a real LLM provider without changing the core conversation and job-processing workflow.

## 4. Mock AI Behavior

The current provider is deterministic and does not call an external AI service.

It uses the supplied conversation history to simulate response generation.

The implementation also supports simulated processing scenarios for exercising the asynchronous workflow:

- Successful response generation.
- Delayed response generation.
- Simulated processing failure.

These scenarios make it possible to test normal processing, long-running requests, and failure recovery without external dependencies.

## 5. Configuration

The service configuration is provided through environment variables.

Create a local `.env` file based on `.env.example` before running the application:

```bash
cp .env.example .env
```

Update the values according to your local environment.

The service uses port `3002` by default in the Conversa architecture.

The backend API must be configured with the corresponding service URL and authentication token:

- `AI_SERVICE_URL` – Base URL of this service.
- `AI_SERVICE_TOKEN` – Shared authentication token used for API-to-service communication.

Ensure the API and AI service use matching authentication tokens.

Do not commit the `.env` file or expose service credentials.

## 6. Installation

Install dependencies:

```bash
npm install
```

## 7. Running the Service

Start the service in development mode:

```bash
npm run start:dev
```

Build the application:

```bash
npm run build
```

Start the production build:

```bash
npm run start:prod
```

The service listens on the configured port, which defaults to `3002`.

## 8. Integration with Backend API

The backend API communicates with the AI service through its configured base URL and service authentication token.

The API's background worker sends the conversation history and requested model to the AI service and receives the generated response.

The API remains responsible for:

- Creating and claiming AI jobs.
- Managing job execution attempts.
- Handling retries and stale job recovery.
- Persisting assistant messages.
- Updating job status.
- Publishing conversation events.

The AI service only handles response generation and does not persist conversation or job state.

## 9. Current Limitations

- No real LLM provider is integrated.
- Responses are deterministic mock outputs.
- Token usage and provider costs are not tracked.
- Provider-specific rate limits and error handling are not implemented.
- Token-by-token response streaming is not supported.
- The service does not persist conversation or job state.

## 10. Future Improvements

Potential improvements include:

- Integrating a real LLM provider.
- Supporting multiple providers and models.
- Adding provider-specific timeout and retry policies.
- Tracking token usage and generation costs.
- Supporting streaming responses.
- Adding provider health checks and observability.

## 11. Scope

The current AI service is intentionally minimal. Its primary purpose is to demonstrate a clear service boundary and enable asynchronous AI response processing without depending on an external LLM provider.