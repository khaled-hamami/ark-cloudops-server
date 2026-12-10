import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { AppModule } from '../app.module.js';
import { UsersService } from '../users/users.service.js';

// Usage : npm run seed:admin
// Lit ADMIN_EMAIL, ADMIN_PASSWORD (et ADMIN_FULLNAME) dans .env, avec la config TypeORM de AppModule.
async function seedAdmin() {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn'],
  });
  try {
    const config = app.get(ConfigService);
    const email = config.get<string>('ADMIN_EMAIL');
    const password = config.get<string>('ADMIN_PASSWORD');
    const fullName = config.get<string>('ADMIN_FULLNAME') ?? 'Administrateur';

    if (!email || !password)
      throw new Error(
        'ADMIN_EMAIL et ADMIN_PASSWORD doivent être définis dans .env',
      );
    if (!email.includes('@')) throw new Error('ADMIN_EMAIL est invalide');
    if (password.length < 8 || password.length > 72)
      throw new Error('ADMIN_PASSWORD doit contenir entre 8 et 72 caractères');

    const result = await app
      .get(UsersService)
      .creerAdminInitial(email, password, fullName);
    if (result.cree) console.log(`[seed] Administrateur créé : ${email}`);
    else console.log(`[seed] Rien à faire : ${result.motif}`);
  } catch (error: any) {
    console.error(`[seed] Échec : ${error?.message ?? error}`);
    process.exitCode = 1;
  } finally {
    await app.close();
  }
}

await seedAdmin();
