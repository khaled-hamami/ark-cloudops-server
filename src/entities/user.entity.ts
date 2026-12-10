import { Column, Entity, JoinTable, ManyToMany, PrimaryGeneratedColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { Team } from './team.entity.js';
import { Role } from './role.enum.js';

@Entity()
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  email: string;

  // select: false -> le hash n'est jamais chargé par défaut (login: addSelect)
  @Column({ select: false })
  password: string;

  @Column()
  fullName: string;

  @Column({ type: 'enum', enum: Role, default: Role.VIEWER })
  role: Role;

  @ManyToMany(() => Team, (team) => team.members)
  @JoinTable() // creates the link table between users and teams
  teams: Relation<Team>[];
}