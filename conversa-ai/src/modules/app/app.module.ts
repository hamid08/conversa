import { AiModule } from '@app/ai/ai.module';
import { ServiceTokenGuard } from '@common/guards/service-token.guard';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),

    AiModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ServiceTokenGuard,
    },
  ],
})
export class AppModule {}
