import { createParamDecorator, ExecutionContext } from '@nestjs/common';

import { CurrentUser } from '@common/interfaces/current-user';

export const User = createParamDecorator(
  (_data: unknown, context: ExecutionContext): CurrentUser => {
    const request = context.switchToHttp().getRequest<{
      user: CurrentUser;
    }>();

    return request.user;
  },
);
