# Conversa – Design Decisions

This document describes the main technical decisions made during the implementation of Conversa, including message persistence, idempotency, concurrency control, background processing, and failure recovery.

It focuses on the current implementation rather than the initial architecture proposal.

## 1. Atomic Message and Job Creation

### Decision

A user message and its corresponding AI job are persisted within a single database transaction.

### Rationale

A user message that requires AI processing must not exist without a corresponding job. Similarly, an AI job must not reference a message that was not successfully persisted.

If either operation fails, the entire transaction is rolled back.

### Current Behavior

When a user submits a message:

1. The user message is created.
2. An AI job is created with the `PENDING` status.
3. Both operations are committed together.

This ensures that message persistence and job creation remain consistent.

## 2. Message Idempotency

### Problem

A client may submit a message successfully while losing the HTTP response due to a network interruption.

If the client retries the same request, the backend must avoid creating a duplicate message and another AI job.

### Decision

The implementation uses an idempotency key associated with a conversation.

A unique database constraint is defined on:

`(conversationId, idempotencyKey)`

The frontend generates a unique identifier for each message submission and sends it with the request.

### Result

Repeated submissions using the same idempotency key within the same conversation cannot create multiple message records.

The backend can identify an already-persisted message instead of treating the retry as a new submission.

The idempotency key is nullable at the database level, so the uniqueness guarantee applies to requests that provide a key.

## 3. AI Job Lifecycle

Each user message that requires AI processing has one corresponding AI job.

The job lifecycle is represented by the following statuses:

| Status | Description |
|---|---|
| `PENDING` | Waiting to be processed |
| `PROCESSING` | Claimed by a worker |
| `COMPLETED` | Successfully processed |
| `FAILED` | Processing failed |

The job also tracks execution information, including its execution count and error details.

### Decision

The same job record is reused when a failed job is retried.

A retry changes the job status from `FAILED` back to `PENDING`. The execution count is incremented when the worker claims the job again.

This preserves the history of execution attempts within a single job record.

## 4. Conversation History Consistency

### Problem

Consider two user messages submitted to the same conversation:

- Message A
- Message B

If both are submitted before the first job finishes, processing A must not accidentally include B in its AI context.

Otherwise, the result of A would depend on a message that was submitted later.

### Decision

The worker builds the history for each job using the creation time of the job's associated user message as an upper boundary.

Messages are ordered by:

1. `createdAt` ascending.
2. `id` ascending as a deterministic tie-breaker.

The history includes the messages relevant to the current job and stops at the user message associated with that job.

### Result

Each job processes the conversation context up to its own user message.

Later user messages are excluded from earlier jobs.

This provides a consistent context boundary even when multiple messages are submitted before previous jobs finish.

## 5. Message Ordering

### Initial Proposal

The initial architecture considered assigning a numeric sequence to every message.

A sequence counter could have been maintained on the conversation record and incremented under a database lock.

### Current Decision

The current implementation does not use a dedicated numeric sequence field.

Instead, messages are ordered using:

`createdAt ASC, id ASC`

This provides deterministic ordering when timestamps are equal.

### Trade-off

This approach avoids introducing a separate sequence-allocation mechanism.

However, it represents chronological ordering based on persisted timestamps and IDs, rather than an explicit business-level sequence allocated under a conversation lock.

## 6. Concurrency and Job Processing

### Decision

Jobs belonging to the same conversation are processed sequentially, while jobs from different conversations can be processed concurrently.

The current worker:

- Polls for pending jobs periodically.
- Retrieves eligible jobs in batches.
- Groups jobs by conversation.
- Processes jobs sequentially within each conversation.
- Processes different conversation groups concurrently, subject to the configured concurrency limit.

The current configuration uses a batch size of 10 jobs and allows up to 5 conversation groups to be processed concurrently.

### Rationale

Conversation history introduces an ordering dependency between jobs in the same conversation.

Processing those jobs sequentially prevents a later job from being processed before an earlier blocking job in the normal processing flow.

At the same time, independent conversations do not need to wait for one another.

### Job Claiming

The worker claims jobs through conditional database updates.

A job is moved to `PROCESSING` only if it is still eligible for claiming. The claim operation also increments the execution count.

The eligibility checks prevent a job from being claimed while an older job in the same conversation is still blocking its execution.

This conditional state transition helps prevent competing workers from successfully claiming the same job.

The current implementation does not use PostgreSQL `SELECT FOR UPDATE SKIP LOCKED`.

### Runtime Limitation

The worker currently runs inside the NestJS API process.

Polling coordination and the configured concurrency limit are process-local. Although conditional database updates provide protection against competing claims, this should not be treated as a complete distributed worker architecture.

A future multi-instance deployment would require additional coordination and operational considerations.

## 7. Atomic Assistant Response Persistence

### Problem

A worker may generate an assistant response but fail while updating the corresponding job.

If the response and job status are persisted separately, the system could end up with an assistant message while the job remains incomplete.

A subsequent execution could then create another response.

### Decision

The assistant message creation and the transition of the job to `COMPLETED` are performed in the same database transaction.

The job update also checks the expected processing state and execution count.

### Result

If the job update cannot be completed, the transaction is rolled back, including the assistant message creation.

The execution count acts as a fencing value: an outdated execution cannot successfully finalize a job after a newer execution has taken ownership.

### Scope

This protects database finalization from stale executions. It does not guarantee that the AI computation itself will never be repeated.

The current database design also does not rely on a dedicated unique constraint on the assistant reply's reference to its originating job.

## 8. Failure Recovery

### Retry Strategy

AI processing can fail because of service errors, timeouts, or other runtime problems.

Instead of permanently failing a job after its first unsuccessful attempt, the implementation reuses the same job record and allows a limited number of retries.

### Decision

A job can be executed up to three times.

When processing fails:

1. The job is marked as `FAILED`.
2. The error information and execution details are recorded.
3. If retry attempts remain, the job becomes eligible for another attempt after a delay.
4. The worker can claim it again when its retry time is reached.

The retry delay uses exponential backoff:

`delay = 2^executionCount × 1000 ms`

The execution count is incremented when the job is claimed, not when the failure is recorded.

### Final Failure

When the maximum number of attempts has been reached, the job is not scheduled for another retry.

Instead, a system message is created to represent the final processing failure. The conversation timestamp is also updated.

This gives the conversation a persisted indication that the AI response could not be generated.

### Stale Processing Jobs

A worker may terminate unexpectedly while a job is in the `PROCESSING` state.

Such a job would otherwise remain stuck and never become eligible for processing again.

To handle this condition, the worker periodically checks for jobs that have remained in `PROCESSING` beyond the configured stale-job timeout.

The current timeout is five minutes.

### Recovery Behavior

When a stale job is detected:

1. Its processing state is treated as an unsuccessful attempt.
2. The job is marked as `FAILED`.
3. If attempts remain, it can become eligible for retry after the configured backoff.
4. If the maximum number of attempts has been reached, a final system message is created.

Recovery and the related database changes are performed transactionally.

### Trade-offs

Stale-job recovery improves resilience against worker interruptions, but it cannot determine with certainty whether an interrupted AI request was actually completed by the external service.

Consequently, an AI computation may be repeated after recovery.

The execution-count check protects database finalization from outdated executions, but it does not provide exactly-once execution guarantees for the AI service.

## 9. Real-time Event Delivery

### Decision

Server-Sent Events are used to notify clients about conversation changes.

Events are published after the corresponding database transaction has committed.

This means the event is not sent before the persisted state is available through the HTTP API.

### Rationale

The database is the source of truth. SSE is only a notification mechanism and is not responsible for storing or delivering the authoritative conversation state.

### Failure Handling

Event publication errors are logged and handled separately from the already-committed database transaction.

A failure to publish an event does not roll back a successfully persisted assistant response or system message.

If a client disconnects or misses an event, it can retrieve the latest conversation state through the regular HTTP API.

### Trade-off

The current implementation does not use the transactional outbox pattern.

Therefore, a process failure between committing a database transaction and publishing its corresponding event can result in a missed notification.

The client must rely on HTTP retrieval to reconcile its state.

## 10. AI Service Boundary

### Decision

AI response generation is isolated behind a dedicated AI service and an API-side client abstraction.

The background worker does not implement AI generation itself. It delegates generation to the AI service through the client boundary.

### Rationale

This separation keeps job orchestration and persistence responsibilities independent from the AI provider implementation.

It also allows the current deterministic Mock AI implementation to be replaced by a real LLM integration without redesigning the conversation and job-processing workflow.

### Current Scope

The AI service provides deterministic response generation and supports simulated processing behavior for testing the asynchronous workflow.

No external LLM provider or credentials are required to run the current implementation.

## 11. Deployment and Scaling Trade-offs

### Current Decision

The API and worker run in the same NestJS application process, while the AI service runs as a separate application.

This keeps the current deployment relatively simple and avoids introducing additional infrastructure for the assignment.

### Limitations

The current implementation is designed for a minimal deployment rather than unrestricted horizontal scaling.

In particular:

- Worker polling and concurrency limits are process-local.
- There is no dedicated distributed worker coordination mechanism.
- SSE notifications are not backed by a shared event broker.
- Event delivery does not use a transactional outbox.
- AI execution is not guaranteed to happen exactly once.

### Future Improvements

If the application needs to support multiple API instances and independently scaled workers, the architecture could evolve to include:

- A dedicated worker process.
- More explicit database-level job claiming and locking.
- A shared event transport or message broker.
- A transactional outbox for reliable event publication.
- Stronger execution deduplication at the AI service boundary.

These improvements are intentionally outside the current implementation scope.

## 12. Summary

The current design prioritizes consistency and predictable behavior across the core conversation workflow.

The main decisions are:

- User message creation and AI job creation are atomic.
- Idempotency keys protect message submission against duplicate requests.
- Each user message has a corresponding AI job.
- Messages are ordered deterministically using timestamps and IDs.
- Jobs within a conversation are processed sequentially.
- Independent conversations can be processed concurrently.
- Assistant response persistence and job completion are atomic.
- Failed jobs support bounded retries and stale-job recovery.
- SSE provides notifications while PostgreSQL remains the source of truth.
- AI generation is isolated behind a separate service boundary.

The implementation deliberately avoids claiming distributed processing or exactly-once AI execution guarantees that are not provided by the current architecture.