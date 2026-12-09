import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { Relation } from 'typeorm';
import { Team } from './team.entity.js';
import { Environment } from './environment.entity.js';
import { Server } from './server.entity.js';
@Entity()
export class Project {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(() => Team, (team) => team.projects, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  team: Relation<Team>;

  @OneToMany(() => Environment, (env) => env.project)
  environments: Relation<Environment>[];

  @OneToMany(() => Server, (server) => server.project)
  servers: Relation<Server>[];
}
