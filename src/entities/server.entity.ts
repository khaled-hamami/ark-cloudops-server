import { Column, Entity, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { Project } from './project.entity.js';
import { Application } from './application.entity.js';
import { Metric } from './metric.entity.js';
import { AlertRule } from './alert-rule.entity.js';

@Entity()
export class Server {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column()
  provider: string; // OVH, AWS...

  @Column()
  region: string;

  @Column()
  cpu: number; // number of cores

  @Column()
  ram: number; // in GB

  @Column()
  storage: number; // in GB

  @Column()
  ip: string;

  @Column({ default: 'online' })
  status: string; // online, offline, maintenance

  @ManyToOne(() => Project, (project) => project.servers, { onDelete: 'CASCADE' })
  project: Relation<Project>;

  @OneToMany(() => Application, (app) => app.server)
  applications: Relation<Application>[];

  @OneToMany(() => Metric, (metric) => metric.server)
  metrics: Relation<Metric>[];

  @OneToMany(() => AlertRule, (rule) => rule.server)
  alertRules: Relation<AlertRule>[];
}