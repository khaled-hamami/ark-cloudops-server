import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { RoleEnum } from '../entities/role.enum.js';
import type { UtilisateurConnecte } from '../generics/utilisateur-public.js';
import { JwtAuthGuard } from '../jwt-auth/jwt-auth.guard.js';
import { Roles } from '../roles/roles.decorator.js';
import { RolesGuard } from '../roles/roles.guard.js';
import { UpdateProfilDto } from './dto/update-profil.dto.js';
import { UpdateUtilisateurDto } from './dto/update-utilisateur.dto.js';
import { UsersService } from './users.service.js';

type RequeteAuthentifiee = Request & { user: UtilisateurConnecte };

// Ordre des guards : JwtAuthGuard (401) puis RolesGuard (403)
@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(private usersSer: UsersService) {}

  // Les routes /me sont déclarées avant /:id (sinon "me" serait pris pour un id)
  @Get('me')
  async getMyProfile(@Req() request: RequeteAuthentifiee) {
    const result = await this.usersSer.chercherProfil(request.user.id);
    return { message: 'Profil récupéré', result };
  }

  @Patch('me')
  async updateMyProfile(
    @Req() request: RequeteAuthentifiee,
    @Body() body: UpdateProfilDto,
  ) {
    const result = await this.usersSer.modifierProfil(request.user.id, body);
    return { message: 'Profil modifié avec succès', result };
  }

  @Get()
  @Roles(RoleEnum.ADMIN)
  async getAllUsers() {
    const result = await this.usersSer.chercherTousLesUtilisateurs();
    return { message: 'Liste des utilisateurs', result };
  }

  @Patch(':id')
  @Roles(RoleEnum.ADMIN)
  async updateUser(
    @Req() request: RequeteAuthentifiee,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateUtilisateurDto,
  ) {
    const result = await this.usersSer.modifierUtilisateur(
      id,
      body,
      request.user.id,
    );
    return { message: 'Utilisateur modifié avec succès', result };
  }

  @Delete(':id')
  @Roles(RoleEnum.ADMIN)
  async deleteUser(
    @Req() request: RequeteAuthentifiee,
    @Param('id', ParseIntPipe) id: number,
  ) {
    const result = await this.usersSer.supprimerUtilisateur(
      id,
      request.user.id,
    );
    return { message: 'Utilisateur supprimé avec succès', result };
  }
}
