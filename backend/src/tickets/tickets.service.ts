import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  Ticket,
  type TicketState,
  type TicketType,
} from '../entities/ticket.entity';
import { Team } from '../entities/team.entity';
import { Epic } from '../entities/epic.entity';

export interface TicketView {
  id: string;
  teamId: string;
  type: TicketType;
  state: TicketState;
  epicId: string | null;
  epicTitle: string | null;
  title: string;
  body: string;
  createdAt: string;
  modifiedAt: string;
  createdById: string;
  createdByEmail: string | null;
}

export interface TicketFilters {
  type?: TicketType;
  epicId?: string;
  q?: string;
}

export interface CreateTicketInput {
  teamId: string;
  type: TicketType;
  title: string;
  body: string;
  epicId?: string | null;
}

export interface UpdateTicketInput {
  teamId?: string;
  type?: TicketType;
  state?: TicketState;
  epicId?: string | null;
  title?: string;
  body?: string;
}

@Injectable()
export class TicketsService {
  constructor(
    @InjectRepository(Ticket)
    private readonly tickets: Repository<Ticket>,
    @InjectRepository(Team)
    private readonly teams: Repository<Team>,
    @InjectRepository(Epic)
    private readonly epics: Repository<Epic>,
  ) {}

  async findByTeam(
    teamId: string,
    filters: TicketFilters,
  ): Promise<TicketView[]> {
    const qb = this.tickets
      .createQueryBuilder('t')
      .leftJoinAndSelect('t.epic', 'e')
      .leftJoinAndSelect('t.createdBy', 'u')
      .where('t.teamId = :teamId', { teamId });

    if (filters.type) qb.andWhere('t.type = :type', { type: filters.type });
    if (filters.epicId) qb.andWhere('t.epicId = :epicId', { epicId: filters.epicId });
    if (filters.q) {
      qb.andWhere('LOWER(t.title) LIKE :q', {
        q: `%${filters.q.toLowerCase()}%`,
      });
    }

    // Board ordering: most recently modified first.
    qb.orderBy('t.modifiedAt', 'DESC');

    const rows = await qb.getMany();
    return rows.map((t) => this.toView(t));
  }

  async findOne(id: string): Promise<TicketView> {
    const ticket = await this.tickets.findOne({
      where: { id },
      relations: { epic: true, createdBy: true },
    });
    if (!ticket) throw new NotFoundException('Ticket not found.');
    return this.toView(ticket);
  }

  async create(createdById: string, input: CreateTicketInput): Promise<TicketView> {
    await this.assertTeamExists(input.teamId);

    const epicId = input.epicId ?? null;
    if (epicId) await this.assertEpicInTeam(epicId, input.teamId);

    const now = new Date();
    const ticket = await this.tickets.save(
      this.tickets.create({
        teamId: input.teamId,
        type: input.type,
        state: 'new',
        epicId,
        title: input.title,
        body: input.body,
        createdById,
        modifiedAt: now,
      }),
    );
    return this.findOne(ticket.id);
  }

  async update(id: string, input: UpdateTicketInput): Promise<TicketView> {
    const ticket = await this.tickets.findOne({ where: { id } });
    if (!ticket) throw new NotFoundException('Ticket not found.');

    let changed = false;

    // Team
    const nextTeamId =
      input.teamId !== undefined ? input.teamId : ticket.teamId;
    if (input.teamId !== undefined && input.teamId !== ticket.teamId) {
      await this.assertTeamExists(input.teamId);
      changed = true;
    }

    // Epic (may be set to null). Validate against the *effective* team so a
    // team change with a now-foreign epic is rejected even if the client
    // forgot to clear it.
    const nextEpicId =
      input.epicId !== undefined ? input.epicId : ticket.epicId;
    if (input.epicId !== undefined || input.teamId !== undefined) {
      if (nextEpicId) await this.assertEpicInTeam(nextEpicId, nextTeamId);
    }
    if (nextEpicId !== ticket.epicId) changed = true;

    if (input.type !== undefined && input.type !== ticket.type) changed = true;
    if (input.state !== undefined && input.state !== ticket.state) changed = true;
    if (input.title !== undefined && input.title !== ticket.title) changed = true;
    if (input.body !== undefined && input.body !== ticket.body) changed = true;

    // Saving unchanged values must not advance modified_at.
    if (!changed) {
      return this.findOne(id);
    }

    ticket.teamId = nextTeamId;
    ticket.epicId = nextEpicId;
    if (input.type !== undefined) ticket.type = input.type;
    if (input.state !== undefined) ticket.state = input.state;
    if (input.title !== undefined) ticket.title = input.title;
    if (input.body !== undefined) ticket.body = input.body;
    ticket.modifiedAt = new Date();

    await this.tickets.save(ticket);
    return this.findOne(id);
  }

  async remove(id: string): Promise<void> {
    const ticket = await this.tickets.findOne({ where: { id } });
    if (!ticket) throw new NotFoundException('Ticket not found.');
    // Comments cascade-delete via the FK.
    await this.tickets.delete({ id });
  }

  private async assertTeamExists(teamId: string): Promise<void> {
    const team = await this.teams.findOne({ where: { id: teamId } });
    if (!team) throw new NotFoundException('Team not found.');
  }

  private async assertEpicInTeam(epicId: string, teamId: string): Promise<void> {
    const epic = await this.epics.findOne({ where: { id: epicId } });
    if (!epic) throw new NotFoundException('Epic not found.');
    if (epic.teamId !== teamId) {
      throw new BadRequestException(
        'The selected epic belongs to a different team.',
      );
    }
  }

  private toView(t: Ticket): TicketView {
    return {
      id: t.id,
      teamId: t.teamId,
      type: t.type,
      state: t.state,
      epicId: t.epicId,
      epicTitle: t.epic ? t.epic.title : null,
      title: t.title,
      body: t.body,
      createdAt: t.createdAt.toISOString(),
      modifiedAt: t.modifiedAt.toISOString(),
      createdById: t.createdById,
      createdByEmail: t.createdBy ? t.createdBy.email : null,
    };
  }
}
