import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';

@Controller('auth')
export class AuthController {
  constructor(private authSer: AuthService) {}

  @Post('register')
  async register(@Body() credentials: RegisterDto) {
    const data = await this.authSer.inscription(credentials);
    return {
      message: "Utilisateur d'id " + data.id + ' créé avec succès',
      result: data,
    };
  }

  @Post('login')
  @HttpCode(200)
  async login(@Body() credentials: LoginDto) {
    const response = await this.authSer.seConnecter(credentials);
    return {
      message: 'Utilisateur authentifié',
      result: response,
    };
  }
}
