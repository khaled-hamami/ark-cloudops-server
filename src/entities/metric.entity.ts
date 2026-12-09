import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { Server } from './server.entity.js';

@Entity()
export class Metric {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'float' })
  cpuUsage: number;

  @Column({ type: 'float' })
  ramUsage: number;

  @Column()
  isUp: boolean;

  @CreateDateColumn()
  timestamp: Date;

  @ManyToOne(() => Server, (server) => server.metrics, { onDelete: 'CASCADE' })
  server: Relation<Server>;
}