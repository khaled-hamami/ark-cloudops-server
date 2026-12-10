import { ValidationPipe } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import request from 'supertest';
import { AppModule } from './../src/app.module.js';
import { UsersService } from './../src/users/users.service.js';

// SÉCURITÉ : ces tests vident la table user. Ils ne tournent que sur une base dont
// le nom finit par "_test" :  DB_NAME=ark_test npm run test:e2e -- test/auth.e2e-spec.ts
const baseDeTest = process.env.DB_NAME?.endsWith('_test') ?? false;

describe.skipIf(!baseDeTest)('Phase 2 - Auth, JWT, rôles, users (e2e)', () => {
  let app: INestApplication;
  let http: any;
  let ds: DataSource;
  let jwt: JwtService;

  const admin = {
    email: 'admin@ark.test',
    password: 'AdminPass123',
    fullName: 'Admin',
  };
  const alice = {
    email: 'alice@ark.test',
    password: 'AlicePass123',
    fullName: 'Alice',
  };
  const bob = {
    email: 'bob@ark.test',
    password: 'BobPass12345',
    fullName: 'Bob',
  };

  const login = async (u: { email: string; password: string }) =>
    (
      await request(http)
        .post('/auth/login')
        .send({ email: u.email, password: u.password })
    ).body.result?.access_token as string;
  const auth = (t: string) => ({ Authorization: `Bearer ${t}` });

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true })); // même config que main.ts
    await app.init();
    http = app.getHttpServer();
    ds = app.get(DataSource);
    jwt = app.get(JwtService, { strict: false });
    await ds.query('DELETE FROM user_teams_team');
    await ds.query('DELETE FROM user');
    await app
      .get(UsersService)
      .creerAdminInitial(admin.email, admin.password, admin.fullName);
  });

  afterAll(async () => {
    await app?.close();
  });

  describe('Inscription', () => {
    it('crée un VIEWER, sans exposer le hash, et stocke un hash bcrypt', async () => {
      const res = await request(http)
        .post('/auth/register')
        .send(alice)
        .expect(201);
      expect(res.body.result.role).toBe('VIEWER');
      expect(res.body.result.password).toBeUndefined();
      expect(JSON.stringify(res.body)).not.toContain('$2');
      const [row] = await ds.query(
        'SELECT password, role FROM user WHERE email = ?',
        [alice.email],
      );
      expect(row.password).toMatch(/^\$2[aby]\$/);
      expect(row.password).not.toBe(alice.password);
      expect(row.role).toBe('VIEWER');
    });

    it('ignore un rôle ADMIN envoyé par le client', async () => {
      const res = await request(http)
        .post('/auth/register')
        .send({ ...bob, role: 'ADMIN' })
        .expect(201);
      expect(res.body.result.role).toBe('VIEWER');
    });

    it('rejette un email déjà utilisé (409)', async () => {
      await request(http).post('/auth/register').send(alice).expect(409);
    });

    it('valide les données (400)', async () => {
      await request(http)
        .post('/auth/register')
        .send({ email: 'pas-un-mail', password: 'x', fullName: '' })
        .expect(400);
    });
  });

  describe('Connexion', () => {
    it('renvoie un JWT contenant { sub, role }', async () => {
      const res = await request(http)
        .post('/auth/login')
        .send({ email: alice.email, password: alice.password })
        .expect(200);
      const token = res.body.result.access_token;
      expect(typeof token).toBe('string');
      const payload: any = jwt.decode(token);
      const [row] = await ds.query('SELECT id FROM user WHERE email = ?', [
        alice.email,
      ]);
      expect(payload.sub).toBe(row.id);
      expect(payload.role).toBe('VIEWER');
      expect(res.body.result.user.password).toBeUndefined();
    });

    it('rejette un mauvais mot de passe et un email inconnu (401)', async () => {
      await request(http)
        .post('/auth/login')
        .send({ email: alice.email, password: 'faux-faux-faux' })
        .expect(401);
      await request(http)
        .post('/auth/login')
        .send({ email: 'nobody@ark.test', password: 'whatever123' })
        .expect(401);
    });
  });

  describe('JWT', () => {
    it('sans token -> 401', async () => {
      await request(http).get('/users/me').expect(401);
    });
    it('token invalide -> 401', async () => {
      await request(http).get('/users/me').set(auth('pas.un.jwt')).expect(401);
      const mauvaiseSignature = new JwtService({
        secret: 'un-autre-secret',
      }).sign({ sub: 1, role: 'ADMIN' });
      await request(http)
        .get('/users/me')
        .set(auth(mauvaiseSignature))
        .expect(401);
    });
    it('token expiré -> 401', async () => {
      const [row] = await ds.query('SELECT id FROM user WHERE email = ?', [
        alice.email,
      ]);
      const expire = jwt.sign(
        { sub: row.id, role: 'VIEWER' },
        { expiresIn: -60 },
      );
      await request(http).get('/users/me').set(auth(expire)).expect(401);
    });
  });

  describe('Rôles', () => {
    it('VIEWER sur route ADMIN -> 403, ADMIN -> 200', async () => {
      const tViewer = await login(alice);
      const tAdmin = await login(admin);
      await request(http).get('/users').set(auth(tViewer)).expect(403);
      const res = await request(http)
        .get('/users')
        .set(auth(tAdmin))
        .expect(200);
      expect(res.body.result.length).toBeGreaterThanOrEqual(3);
      expect(JSON.stringify(res.body)).not.toContain('password');
    });
  });

  describe('Profil /users/me', () => {
    it('GET renvoie le profil courant sans hash', async () => {
      const res = await request(http)
        .get('/users/me')
        .set(auth(await login(alice)))
        .expect(200);
      expect(res.body.result.email).toBe(alice.email);
      expect(res.body.result.password).toBeUndefined();
    });

    it('PATCH modifie le profil mais pas le rôle', async () => {
      const t = await login(alice);
      const res = await request(http)
        .patch('/users/me')
        .set(auth(t))
        .send({ fullName: 'Alice B.', role: 'ADMIN' })
        .expect(200);
      expect(res.body.result.fullName).toBe('Alice B.');
      expect(res.body.result.role).toBe('VIEWER');
      const [row] = await ds.query('SELECT role FROM user WHERE email = ?', [
        alice.email,
      ]);
      expect(row.role).toBe('VIEWER');
    });

    it("PATCH /users/me ne touche que l'utilisateur du token (un id client est ignoré)", async () => {
      const [bobRow] = await ds.query('SELECT id FROM user WHERE email = ?', [
        bob.email,
      ]);
      await request(http)
        .patch('/users/me')
        .set(auth(await login(alice)))
        .send({ id: bobRow.id, fullName: 'Pirate' })
        .expect(200);
      const [after] = await ds.query('SELECT fullName FROM user WHERE id = ?', [
        bobRow.id,
      ]);
      expect(after.fullName).toBe(bob.fullName);
    });

    it('PATCH re-hashe le mot de passe', async () => {
      const t = await login(alice);
      await request(http)
        .patch('/users/me')
        .set(auth(t))
        .send({ password: 'NouveauPass123' })
        .expect(200);
      await request(http)
        .post('/auth/login')
        .send({ email: alice.email, password: alice.password })
        .expect(401);
      await request(http)
        .post('/auth/login')
        .send({ email: alice.email, password: 'NouveauPass123' })
        .expect(200);
      alice.password = 'NouveauPass123';
    });

    it('rejette un email déjà pris (409)', async () => {
      await request(http)
        .patch('/users/me')
        .set(auth(await login(alice)))
        .send({ email: bob.email })
        .expect(409);
    });
  });

  describe('Gestion admin /users', () => {
    let bobId: number;
    beforeAll(async () => {
      [{ id: bobId }] = await ds.query('SELECT id FROM user WHERE email = ?', [
        bob.email,
      ]);
    });

    it('VIEWER -> 403 sur PATCH et DELETE', async () => {
      const t = await login(alice);
      await request(http)
        .patch(`/users/${bobId}`)
        .set(auth(t))
        .send({ role: 'ADMIN' })
        .expect(403);
      await request(http).delete(`/users/${bobId}`).set(auth(t)).expect(403);
    });

    it('ADMIN change un rôle (effet immédiat) et le nom', async () => {
      const tAdmin = await login(admin);
      const res = await request(http)
        .patch(`/users/${bobId}`)
        .set(auth(tAdmin))
        .send({ role: 'DEVOPS', fullName: 'Bob Dev' })
        .expect(200);
      expect(res.body.result.role).toBe('DEVOPS');
      expect(res.body.result.password).toBeUndefined();
      const tBob = await login(bob);
      expect((jwt.decode(tBob) as any).role).toBe('DEVOPS');
      await request(http).get('/users').set(auth(tBob)).expect(403); // DEVOPS n'est pas ADMIN
    });

    it('valide le rôle et les ids (400), utilisateur inexistant (404)', async () => {
      const tAdmin = await login(admin);
      await request(http)
        .patch(`/users/${bobId}`)
        .set(auth(tAdmin))
        .send({ role: 'SUPERUSER' })
        .expect(400);
      await request(http)
        .patch('/users/abc')
        .set(auth(tAdmin))
        .send({})
        .expect(400);
      await request(http)
        .patch('/users/999999')
        .set(auth(tAdmin))
        .send({ fullName: 'x' })
        .expect(404);
      await request(http).delete('/users/999999').set(auth(tAdmin)).expect(404);
    });

    it('un ADMIN ne peut ni changer son rôle ni supprimer son compte (403)', async () => {
      const tAdmin = await login(admin);
      const adminId = (jwt.decode(tAdmin) as any).sub;
      await request(http)
        .patch(`/users/${adminId}`)
        .set(auth(tAdmin))
        .send({ role: 'VIEWER' })
        .expect(403);
      await request(http)
        .delete(`/users/${adminId}`)
        .set(auth(tAdmin))
        .expect(403);
    });

    it('ADMIN supprime un utilisateur ; son ancien token devient invalide (401)', async () => {
      const tAdmin = await login(admin);
      const tBob = await login(bob);
      await request(http)
        .delete(`/users/${bobId}`)
        .set(auth(tAdmin))
        .expect(200);
      await request(http).get('/users/me').set(auth(tBob)).expect(401);
    });
  });
});
