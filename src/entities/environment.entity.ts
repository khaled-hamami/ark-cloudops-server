import {
  Column,
  Entity,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { Relation } from 'typeorm';
import { Project } from './project.entity.js';
import { Application } from './application.entity.js';

@Entity()
export class Environment {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column()
  type: string; // dev, staging or prod

  @ManyToOne(() => Project, (project) => project.environments, {
    onDelete: 'CASCADE',
  })
  project: Relation<Project>;

  @OneToMany(() => Application, (app) => app.environment)
  applications: Relation<Application>[];
}
