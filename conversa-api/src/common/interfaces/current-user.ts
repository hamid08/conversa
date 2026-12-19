import { UserRole } from '@app/users/enums/user-role.enum';

export interface CurrentUser {
  sub: string;
  email: string;
  role: UserRole;
}
