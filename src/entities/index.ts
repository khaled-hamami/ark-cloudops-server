import { User } from './user.entity.js';
import { Team } from './team.entity.js';
import { Project } from './project.entity.js';
import { Environment } from './environment.entity.js';
import { Server } from './server.entity.js';
import { Application } from './application.entity.js';
import { Metric } from './metric.entity.js';
import { AlertRule } from './alert-rule.entity.js';
import { Alert } from './alert.entity.js';

export const entities = [
  User,
  Team,
  Project,
  Environment,
  Server,
  Application,
  Metric,
  AlertRule,
  Alert,
];
