# Database Migrations

Conversa uses **TypeORM Migrations** to manage database schema changes.

All migration commands automatically ensure that the target database exists before executing.

## 1. Generate a Migration

Generate a migration based on the differences between TypeORM entities and the current database schema:

```bash
npm run migration:generate -- src/database/migrations/AddConversationTitle
```

The generated migration will be saved in:

```text
src/database/migrations/
```

## 2. Create an Empty Migration

Create an empty migration file for custom database changes:

```bash
npm run migration:create -- src/database/migrations/CustomMigration
```

Use this when you need to write migration logic manually.

## 3. Show Migration Status

Display all migrations and their execution status:

```bash
npm run migration:show
```

## 4. Run Migrations

Execute all pending migrations:

```bash
npm run migration:run
```

## 5. Revert the Last Migration

Revert the most recently executed migration:

```bash
npm run migration:revert
```

## 6. Database Creation

Create the target database if it does not already exist:

```bash
npm run database:create
```

This command is also executed automatically by migration commands.

## 7. Deployment

Deploy the application using:

```bash
npm run deploy
```

The deployment script executes the following steps:

1. Build the NestJS application.
2. Ensure the database exists and execute pending migrations.
3. Run the admin seed.
4. Start the application in production mode.

Equivalent commands:

```bash
npm run build
npm run migration:run
npm run seed:admin
npm run start:prod
```

## Important Notes

- Always review generated migrations before applying them.
- Never modify migrations that have already been applied to a database.
- Commit migration files to Git.
- Never use `synchronize: true` in production.
- Always run pending migrations before deploying a new application version.
- Migration generation requires the database to be accessible and the TypeORM data source to be correctly configured.
- Make sure environment variables are configured before running database or migration commands.
- Back up production databases before applying potentially destructive migrations.
- The `deploy` script runs the admin seed after migrations. Ensure the seed is safe to execute repeatedly (idempotent).