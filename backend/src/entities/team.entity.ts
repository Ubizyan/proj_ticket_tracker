import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Epic } from './epic.entity';
import { Ticket } from './ticket.entity';

@Entity({ name: 'teams' })
export class Team {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // Trimmed at the service layer; a functional unique index on lower(name)
  // enforces case-insensitive uniqueness.
  @Column({ type: 'text' })
  name: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'modified_at', type: 'timestamptz' })
  modifiedAt: Date;

  @OneToMany(() => Epic, (epic) => epic.team)
  epics: Epic[];

  @OneToMany(() => Ticket, (ticket) => ticket.team)
  tickets: Ticket[];
}
