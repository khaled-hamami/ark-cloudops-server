import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { Server } from './server.entity.js';
import { Environment } from './environment.entity.js';

@Entity()
export class Application {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column()
  version: string;

  @Column({ default: 'running' })
  status: string;

  @ManyToOne(() => Server, (server) => server.applications, { onDelete: 'CASCADE' })
  server: Relation<Server>;

  @ManyToOne(() => Environment, (env) => env.applications, { onDelete: 'CASCADE' })
  environment: Relation<Environment>;
}