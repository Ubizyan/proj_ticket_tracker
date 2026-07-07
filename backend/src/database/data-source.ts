import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { User } from '../entities/user.entity';
import { Team } from '../entities/team.entity';
import { Epic } from '../entities/epic.entity';
import { Ticket } from '../entities/ticket.entity';
import { Comment } from '../entities/comment.entity';
import { VerificationToken } from '../entities/verification-token.entity';

export const entities = [User, Team, Epic, Ticket, Comment, VerificationToken];

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST ?? 'localhost',
  port: parseInt(process.env.DB_PORT ?? '5432', 10),
  username: process.env.DB_USER ?? 'ticket',
  password: process.env.DB_PASSWORD ?? 'ticket',
  database: process.env.DB_NAME ?? 'ticket_tracker',
  entities,
  migrations: [__dirname + '/migrations/*.{ts,js}'],
  // Schema is created ONLY through migrations. Never synchronize.
  synchronize: false,
  logging: process.env.DB_LOGGING === 'true',
});
