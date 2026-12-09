import {
  ConflictException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { RoleEnum } from '../entities/role.enum.js';
import { User } from '../entities/user.entity.js';
import { versUtilisateurPublic } from '../generics/utilisateur-public.js';
import type { UpdateProfilDto } from './dto/update-profil.dto.js';
import type { UpdateUtilisateurDto } from './dto/update-utilisateur.dto.js';

@Injectable()
export class UsersService {
  constructor(@InjectRepository(User) private userRepo: Repository<User>) {}

  // ---------- Profil personnel (id issu du token, jamais de la requête) ----------

  async chercherProfil(userId: number) {
    const u = await this.chercherUtilisateurParId(userId);
    return versUtilisateurPublic(u);
  }

  async modifierProfil(userId: number, uProfil: UpdateProfilDto) {
    // Champs copiés un par un : le rôle ne peut jamais passer par ici
    return this.appliquerModifications(userId, {
      email: uProfil.email,
      fullName: uProfil.fullName,
      password: uProfil.password,
    });
  }

  // ---------- Gestion des utilisateurs (ADMIN) ----------

  async chercherTousLesUtilisateurs() {
    const users = await this.userRepo.find({ order: { id: 'ASC' } });
    return users.map(versUtilisateurPublic);
  }

  async modifierUtilisateur(
    id: number,
    uUser: UpdateUtilisateurDto,
    adminId: number,
  ) {
    // Un admin change son propre profil via /users/me, pas son rôle
    if (uUser.role !== undefined && id === adminId)
      throw new ForbiddenException(
        'Vous ne pouvez pas modifier votre propre rôle',
      );

    return this.appliquerModifications(id, {
      email: uUser.email,
      fullName: uUser.fullName,
      password: uUser.password,
      role: uUser.role,
    });
  }

  async supprimerUtilisateur(id: number, adminId: number) {
    if (id === adminId)
      throw new ForbiddenException(
        'Vous ne pouvez pas supprimer votre propre compte',
      );

    const u = await this.chercherUtilisateurParId(id);
    try {
      await this.userRepo.remove(u);
    } catch (error) {
      console.error(error);
      throw new InternalServerErrorException(
        "Une erreur serveur est survenue lors de la suppression de l'utilisateur.",
      );
    }
    return { id };
  }

  // ---------- Seed : premier administrateur ----------

  async creerAdminInitial(email: string, password: string, fullName: string) {
    const emailNormalise = email.trim().toLowerCase();

    const adminExistant = await this.userRepo.findOne({
      where: { role: RoleEnum.ADMIN },
    });
    if (adminExistant)
      return { cree: false, motif: 'Un administrateur existe déjà' };

    // On ne promeut jamais silencieusement un compte inscrit publiquement
    const emailPris = await this.userRepo.findOne({
      where: { email: emailNormalise },
    });
    if (emailPris)
      throw new ConflictException(
        `L'email ${emailNormalise} est déjà utilisé par un compte non administrateur : choisissez un autre ADMIN_EMAIL`,
      );

    const admin = this.userRepo.create({
      email: emailNormalise,
      fullName,
      password: await bcrypt.hash(password, 10),
      role: RoleEnum.ADMIN,
    });
    const saved = await this.userRepo.save(admin);
    return { cree: true, utilisateur: versUtilisateurPublic(saved) };
  }

  // ---------- Privé ----------

  private async chercherUtilisateurParId(id: number) {
    const u = await this.userRepo.findOne({ where: { id } });
    if (!u)
      throw new NotFoundException(`L'utilisateur d'id ${id} n'existe pas`);
    return u;
  }

  private async appliquerModifications(
    id: number,
    modifs: Partial<Pick<User, 'email' | 'fullName' | 'password' | 'role'>>,
  ) {
    const u = await this.chercherUtilisateurParId(id);

    if (modifs.email !== undefined) {
      const email = modifs.email.trim().toLowerCase();
      if (email !== u.email) {
        const pris = await this.userRepo.findOne({ where: { email } });
        if (pris)
          throw new ConflictException('Cette adresse email est déjà utilisée.');
      }
      u.email = email;
    }
    if (modifs.fullName !== undefined) u.fullName = modifs.fullName.trim();
    if (modifs.role !== undefined) u.role = modifs.role;
    // Le mot de passe est re-hashé avec bcrypt, jamais stocké en clair
    if (modifs.password !== undefined)
      u.password = await bcrypt.hash(modifs.password, 10);

    try {
      return versUtilisateurPublic(await this.userRepo.save(u));
    } catch (error: any) {
      if (error?.code === 'ER_DUP_ENTRY')
        throw new ConflictException('Cette adresse email est déjà utilisée.');
      console.error(error);
      throw new InternalServerErrorException(
        'Une erreur serveur est survenue lors de la modification.',
      );
    }
  }
}
