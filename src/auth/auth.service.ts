import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { RoleEnum } from '../entities/role.enum.js';
import { User } from '../entities/user.entity.js';
import { versUtilisateurPublic } from '../generics/utilisateur-public.js';
import type { LoginDto } from './dto/login.dto.js';
import type { RegisterDto } from './dto/register.dto.js';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private userRepo: Repository<User>,
    private jwtSer: JwtService,
  ) {}

  async inscription(identifiants: RegisterDto) {
    const email = identifiants.email.trim().toLowerCase();

    const existant = await this.userRepo.findOne({ where: { email } });
    if (existant)
      throw new ConflictException(
        'Un compte existe déjà avec cette adresse email.',
      );

    // Le rôle n'est JAMAIS lu depuis la requête : inscription publique = VIEWER
    const newUser = this.userRepo.create({
      email,
      fullName: identifiants.fullName.trim(),
      password: await bcrypt.hash(identifiants.password, 10),
      role: RoleEnum.VIEWER,
    });

    try {
      return versUtilisateurPublic(await this.userRepo.save(newUser));
    } catch (error: any) {
      // Course entre deux inscriptions simultanées : la contrainte unique MySQL réagit
      if (error?.code === 'ER_DUP_ENTRY')
        throw new ConflictException(
          'Un compte existe déjà avec cette adresse email.',
        );
      console.error(error);
      throw new InternalServerErrorException(
        "Une erreur serveur est survenue lors de l'inscription.",
      );
    }
  }

  async seConnecter(identifiants: LoginDto) {
    const email = identifiants.email.trim().toLowerCase();

    // password est select:false -> on le demande explicitement
    const u = await this.userRepo
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('user.email = :email', { email })
      .getOne();

    // Même message dans les deux cas : on ne révèle pas si l'email existe
    const messageErreur = 'Email ou mot de passe incorrect';
    if (!u) throw new UnauthorizedException(messageErreur);

    const result = await bcrypt.compare(identifiants.password, u.password);
    if (!result) throw new UnauthorizedException(messageErreur);

    const token = this.jwtSer.sign({ sub: u.id, role: u.role });
    return { access_token: token, user: versUtilisateurPublic(u) };
  }
}
