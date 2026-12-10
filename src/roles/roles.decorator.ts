import { SetMetadata } from '@nestjs/common';
import { RoleEnum } from '../entities/role.enum.js';

export const ROLES_KEY = 'roles';

// Usage : @Roles(RoleEnum.ADMIN, RoleEnum.DEVOPS)
export const Roles = (...roles: RoleEnum[]) => SetMetadata(ROLES_KEY, roles);
