import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ConversationsModule } from '../conversations/conversations.module';
import { MessagesModule } from '../messages/messages.module';
import { AiJobsModule } from '../ai-jobs/ai-jobs.module';
import { AuthModule } from '@app/auth/auth.module';
import { UsersModule } from '@app/users/users.module';
import { AiWorkerModule } from '@app/ai-worker/ai-worker.module';

@Module({
  imports: [
    // Environment Configuration
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),

    // Database Configuration
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres' as const,

        host: configService.getOrThrow<string>('DATABASE_HOST'),
        port: Number(configService.getOrThrow<string>('DATABASE_PORT')),
        username: configService.getOrThrow<string>('DATABASE_USER'),
        password: configService.getOrThrow<string>('DATABASE_PASSWORD'),
        database: configService.getOrThrow<string>('DATABASE_NAME'),

        autoLoadEntities: true,
        synchronize: false,
        migrationsRun: true,

        retryAttempts: 5,
        retryDelay: 3000,

        logging:
          configService.get<string>('NODE_ENV') === 'development'
            ? ['error', 'warn']
            : ['error'],

        migrations: [__dirname + '/database/migrations/*{.js,.ts}'],
      }),
    }),

    // Feature Modules
    ConversationsModule,
    MessagesModule,
    AiJobsModule,
    UsersModule,
    AuthModule,
    AiWorkerModule,
  ],
})
export class AppModule {}
