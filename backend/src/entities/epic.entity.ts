import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Team } from './team.entity';
import { Ticket } from './ticket.entity';

@Entity({ name: 'epics' })
export class Epic {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // The owning team is chosen at creation and never changes.
  @ManyToOne(() => Team, (team) => team.epics, {
    onDelete: 'RESTRICT',
    nullable: false,
  })
  @JoinColumn({ name: 'team_id' })
  team: Team;

  @Column({ name: 'team_id', type: 'uuid' })
  teamId: string;

  @Column({ type: 'text' })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'modified_at', type: 'timestamptz' })
  modifiedAt: Date;

  @OneToMany(() => Ticket, (ticket) => ticket.epic)
  tickets: Ticket[];
}
