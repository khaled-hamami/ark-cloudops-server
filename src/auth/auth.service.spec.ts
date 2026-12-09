import { ConflictException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { RoleEnum } from '../entities/role.enum.js';
import { AuthService } from './auth.service.js';

function creerService(
  options: { existant?: any; utilisateurLogin?: any } = {},
) {
  const qb: any = {
    addSelect: () => qb,
    where: () => qb,
    getOne: async () => options.utilisateurLogin ?? null,
  };
  const repo: any = {
    findOne: vi.fn(async () => options.existant ?? null),
    create: vi.fn((x) => ({ ...x })),
    save: vi.fn(async (x) => ({ id: 1, ...x })),
    createQueryBuilder: () => qb,
  };
  const jwt: any = { sign: vi.fn(() => 'jeton') };
  return { service: new AuthService(repo, jwt), repo, jwt };
}

describe('AuthService', () => {
  it('inscription : rôle VIEWER, mot de passe hashé, hash jamais renvoyé', async () => {
    const { service, repo } = creerService();
    // un client malveillant envoie role: ADMIN -> ignoré
    const dto: any = {
      email: ' A@B.com ',
      password: 'motdepasse1',
      fullName: 'Ann',
      role: 'ADMIN',
    };
    const res: any = await service.inscription(dto);

    const cree = repo.create.mock.calls[0][0];
    expect(cree.role).toBe(RoleEnum.VIEWER);
    expect(cree.email).toBe('a@b.com');
    expect(cree.password).not.toBe('motdepasse1');
    expect(await bcrypt.compare('motdepasse1', cree.password)).toBe(true);
    expect(res.password).toBeUndefined();
  });

  it('inscription : email déjà utilisé -> 409', async () => {
    const { service } = creerService({ existant: { id: 9 } });
    await expect(
      service.inscription({
        email: 'a@b.com',
        password: 'motdepasse1',
        fullName: 'Ann',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('connexion : succès -> JWT avec { sub, role }', async () => {
    const hash = await bcrypt.hash('motdepasse1', 4);
    const { service, jwt } = creerService({
      utilisateurLogin: {
        id: 7,
        email: 'a@b.com',
        role: RoleEnum.DEVOPS,
        password: hash,
      },
    });
    const res: any = await service.seConnecter({
      email: 'a@b.com',
      password: 'motdepasse1',
    });
    expect(jwt.sign).toHaveBeenCalledWith({ sub: 7, role: RoleEnum.DEVOPS });
    expect(res.access_token).toBe('jeton');
    expect(res.user.password).toBeUndefined();
  });

  it('connexion : mauvais mot de passe ou email inconnu -> 401', async () => {
    const hash = await bcrypt.hash('motdepasse1', 4);
    const { service } = creerService({
      utilisateurLogin: {
        id: 7,
        email: 'a@b.com',
        role: RoleEnum.VIEWER,
        password: hash,
      },
    });
    await expect(
      service.seConnecter({ email: 'a@b.com', password: 'faux' }),
    ).rejects.toThrow(UnauthorizedException);
    const { service: s2 } = creerService();
    await expect(
      s2.seConnecter({ email: 'x@y.com', password: 'x' }),
    ).rejects.toThrow(UnauthorizedException);
  });
});
