import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RoleEnum } from '../entities/role.enum.js';
import { ROLES_KEY } from './roles.decorator.js';

// À utiliser APRÈS JwtAuthGuard : @UseGuards(JwtAuthGuard, RolesGuard)
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const rolesRequis = this.reflector.getAllAndOverride<
      RoleEnum[] | undefined
    >(ROLES_KEY, [context.getHandler(), context.getClass()]);
    // Route sans @Roles : tout utilisateur authentifié passe
    if (!rolesRequis || rolesRequis.length === 0) return true;

    const request = context.switchToHttp().getRequest();
    if (!request.user) {
      // RolesGuard exécuté sans JwtAuthGuard avant lui
      throw new UnauthorizedException('Veuillez vous authentifier');
    }
    if (!rolesRequis.includes(request.user.role)) {
      throw new ForbiddenException(
        "Vous n'avez pas le rôle requis pour cette action",
      );
    }
    return true;
  }
}
