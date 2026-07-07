import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Team } from './team.entity';
import { Epic } from './epic.entity';
import { User } from './user.entity';
import { Comment } from './comment.entity';

export const TICKET_TYPES = ['bug', 'feature', 'fix'] as const;
export type TicketType = (typeof TICKET_TYPES)[number];

// Canonical API values, in workflow order.
export const TICKET_STATES = [
  'new',
  'ready_for_implementation',
  'in_progress',
  'ready_for_acceptance',
  'done',
] as const;
export type TicketState = (typeof TICKET_STATES)[number];

@Entity({ name: 'tickets' })
export class Ticket {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Team, (team) => team.tickets, {
    onDelete: 'RESTRICT',
    nullable: false,
  })
  @JoinColumn({ name: 'team_id' })
  team: Team;

  @Column({ name: 'team_id', type: 'uuid' })
  teamId: string;

  @Column({ type: 'enum', enum: TICKET_TYPES })
  type: TicketType;

  @Column({ type: 'enum', enum: TICKET_STATES, default: 'new' })
  state: TicketState;

  // Optional epic; must belong to the same team (enforced in the service layer).
  @ManyToOne(() => Epic, (epic) => epic.tickets, {
    onDelete: 'RESTRICT',
    nullable: true,
  })
  @JoinColumn({ name: 'epic_id' })
  epic: Epic | null;

  @Column({ name: 'epic_id', type: 'uuid', nullable: true })
  epicId: string | null;

  @Column({ type: 'text' })
  title: string;

  @Column({ type: 'text' })
  body: string;

  @ManyToOne(() => User, (user) => user.tickets, {
    onDelete: 'RESTRICT',
    nullable: false,
  })
  @JoinColumn({ name: 'created_by' })
  createdBy: User;

  @Column({ name: 'created_by', type: 'uuid' })
  createdById: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  // NOTE: intentionally NOT an @UpdateDateColumn. The service layer advances
  // this only on an actual field/state change, never on no-op saves and never
  // when a comment is added.
  @Column({ name: 'modified_at', type: 'timestamptz' })
  modifiedAt: Date;

  @OneToMany(() => Comment, (comment) => comment.ticket)
  comments: Comment[];
}
