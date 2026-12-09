import type { User } from '../entities/user.entity.js';

// Retire le hash du mot de passe avant tout renvoi vers le client
export function versUtilisateurPublic(user: User) {
  const { password: _hash, ...utilisateurPublic } = user;
  return utilisateurPublic;
}

// Ce que JwtStrategy place dans request.user
export interface UtilisateurConnecte {
  id: number;
  role: User['role'];
  email: string;
}
