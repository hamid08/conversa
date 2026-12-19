
import { api } from '@/lib/api/client';

import type {
  LoginRequest,
  LoginResponse,
} from './auth.types';

import {
  setAccessToken,
  removeAccessToken,
} from './auth.storage';

export async function login(
  credentials: LoginRequest,
): Promise<LoginResponse> {
  const response = await api.post<LoginResponse>(
    '/auth/login',
    credentials,
  );

  setAccessToken(response.accessToken);

  return response;
}

export function logout(): void {
  removeAccessToken();
}
