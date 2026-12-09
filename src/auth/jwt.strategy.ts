import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { InjectRepository } from '@nestjs/typeorm';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Repository } from 'typeorm';
import { User } from '../entities/user.entity.js';
import type { UtilisateurConnecte } from '../generics/utilisateur-public.js';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    @InjectRepository(User) private userRepo: Repository<User>,
    config: ConfigService,
  ) {
    const secret = config.get<string>('JWT_SECRET');
    if (!secret)
      throw new Error("JWT_SECRET n'est pas défini dans l'environnement");
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false, // un token expiré -> 401
      secretOrKey: secret, // même secret que JwtModule (signature)
    });
  }

  // Appelé après vérification de la signature et de l'expiration
  async validate(payload: {
    sub: number;
    role: string;
  }): Promise<UtilisateurConnecte> {
    const user = await this.userRepo.findOne({ where: { id: payload.sub } });
    if (!user) throw new UnauthorizedException("Cet utilisateur n'existe plus");
    // Le rôle vient de la base (pas du token) : une rétrogradation est immédiate
    return { id: user.id, role: user.role, email: user.email };
  }
}
