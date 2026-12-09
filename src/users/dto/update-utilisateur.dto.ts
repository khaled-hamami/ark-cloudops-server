import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { RoleEnum } from '../../entities/role.enum.js';

// Utilisé uniquement par les routes ADMIN (PATCH /users/:id)
export class UpdateUtilisateurDto {
  @IsOptional()
  @IsEmail({}, { message: 'Adresse email invalide' })
  @MaxLength(255)
  email?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  fullName?: string;

  @IsOptional()
  @IsString()
  @MinLength(8, {
    message: 'Le mot de passe doit contenir au moins 8 caractères',
  })
  @MaxLength(72)
  password?: string;

  @IsOptional()
  @IsEnum(RoleEnum, { message: 'Rôle invalide (ADMIN, DEVOPS ou VIEWER)' })
  role?: RoleEnum;
}
