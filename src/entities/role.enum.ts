export enum Role {
  ADMIN = 'ADMIN',
  DEVOPS = 'DEVOPS',
  VIEWER = 'VIEWER',
}

// Alias utilisé par les modules Auth/Users (même enum que `Role`, pas de doublon)
export const RoleEnum = Role;
export type RoleEnum = Role;
