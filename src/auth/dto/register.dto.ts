import {
  IsEmail,
  IsNotEmpty,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

// Pas de champ `role` : l'inscription publique crée toujours un VIEWER
export class RegisterDto {
  @IsEmail({}, { message: 'Adresse email invalide' })
  @MaxLength(255)
  email: string;

  @IsString()
  @MinLength(8, {
    message: 'Le mot de passe doit contenir au moins 8 caractères',
  })
  @MaxLength(72, {
    message: 'Le mot de passe ne doit pas dépasser 72 caractères',
  })
  password: string;

  @IsString()
  @IsNotEmpty({ message: 'Le nom complet est obligatoire' })
  @MaxLength(255)
  fullName: string;
}
