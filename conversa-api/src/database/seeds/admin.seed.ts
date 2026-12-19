import { NestFactory } from '@nestjs/core';

import { UsersService } from '../../modules/users/users.service';
import { AppModule } from '@app/app/app.module';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);

  try {
    const usersService = app.get(UsersService, { strict: false });

    await usersService.ensureDefaultAdmin();
  } finally {
    await app.close();
  }
}

bootstrap().catch((error) => {
  console.error('Admin seed failed:', error);
  process.exitCode = 1;
});
