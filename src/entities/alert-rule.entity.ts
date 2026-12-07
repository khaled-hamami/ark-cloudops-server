import {
  Column,
  Entity,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { Relation } from 'typeorm';
import { Alert } from './alert.entity.js';
import { Server } from './server.entity.js';
@Entity()
export class AlertRule {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  metricType: string; // cpu or ram

  @Column({ type: 'float' })
  threshold: number; // e.g. 90

  @Column()
  severity: string; // low, medium, high, critical

  @ManyToOne(() => Server, (server) => server.alertRules, {
    onDelete: 'CASCADE',
  })
  server: Relation<Server>;

  @OneToMany(() => Alert, (alert) => alert.rule)
  alerts: Relation<Alert>[];
}
