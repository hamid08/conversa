
import { IS_PUBLIC_KEY } from '@common/decorators/public.decorator';
import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { timingSafeEqual } from 'node:crypto';


@Injectable()
export class ServiceTokenGuard implements CanActivate {
  private readonly serviceToken: string;

  constructor(
    private readonly reflector: Reflector,
    private readonly configService: ConfigService,
  ) {
    const token = this.configService.get<string>('SERVICE_TOKEN');

    if (!token) {
      throw new Error('SERVICE_TOKEN environment variable is required.');
    }

    this.serviceToken = token;
  }

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(
      IS_PUBLIC_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (isPublic) {
      return true;
    }

    const request = context
      .switchToHttp()
      .getRequest<{ headers: Record<string, string | string[] | undefined> }>();

    const authorization = request.headers.authorization;

    if (!authorization || Array.isArray(authorization)) {
      throw new UnauthorizedException('Invalid service token.');
    }

    const [scheme, token] = authorization.split(' ');

    if (
      scheme !== 'Bearer' ||
      !token ||
      token.includes(' ') ||
      !this.isValidToken(token)
    ) {
      throw new UnauthorizedException('Invalid service token.');
    }

    return true;
  }

  private isValidToken(token: string): boolean {
    const expected = Buffer.from(this.serviceToken);
    const received = Buffer.from(token);

    if (expected.length !== received.length) {
      return false;
    }

    return timingSafeEqual(expected, received);
  }
}
