import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

// Profil personnel : PAS de champ `role` (un utilisateur ne peut pas se promouvoir)
export class UpdateProfilDto {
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
}
