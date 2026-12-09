import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

// Token absent, invalide ou expiré -> 401 Unauthorized
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
