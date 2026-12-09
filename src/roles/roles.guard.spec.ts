import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RoleEnum } from '../entities/role.enum.js';
import { Roles } from './roles.decorator.js';
import { RolesGuard } from './roles.guard.js';

class FakeController {
  @Roles(RoleEnum.ADMIN)
  adminOnly() {}

  @Roles(RoleEnum.ADMIN, RoleEnum.DEVOPS)
  adminOuDevops() {}

  libre() {}
}

function contexte(handler: () => void, user?: { role: RoleEnum }) {
  return {
    getHandler: () => handler,
    getClass: () => FakeController,
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  const guard = new RolesGuard(new Reflector());
  // référence aux méthodes décorées (le guard lit les métadonnées via getHandler)
  const c = {
    adminOnly: (FakeController.prototype as any).adminOnly,
    adminOuDevops: (FakeController.prototype as any).adminOuDevops,
    libre: (FakeController.prototype as any).libre,
  };

  it('laisse passer le rôle autorisé', () => {
    expect(
      guard.canActivate(contexte(c.adminOnly, { role: RoleEnum.ADMIN })),
    ).toBe(true);
    expect(
      guard.canActivate(contexte(c.adminOuDevops, { role: RoleEnum.DEVOPS })),
    ).toBe(true);
  });

  it('refuse un rôle non autorisé (403)', () => {
    expect(() =>
      guard.canActivate(contexte(c.adminOnly, { role: RoleEnum.VIEWER })),
    ).toThrow(ForbiddenException);
    expect(() =>
      guard.canActivate(contexte(c.adminOnly, { role: RoleEnum.DEVOPS })),
    ).toThrow(ForbiddenException);
  });

  it('laisse passer une route sans @Roles', () => {
    expect(
      guard.canActivate(contexte(c.libre, { role: RoleEnum.VIEWER })),
    ).toBe(true);
  });

  it("répond 401 si aucun utilisateur n'est authentifié", () => {
    expect(() => guard.canActivate(contexte(c.adminOnly))).toThrow(
      UnauthorizedException,
    );
  });
});
