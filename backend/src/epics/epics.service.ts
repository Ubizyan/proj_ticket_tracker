import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Epic } from '../entities/epic.entity';
import { Team } from '../entities/team.entity';

export interface EpicView {
  id: string;
  teamId: string;
  title: string;
  description: string | null;
  createdAt: string;
  modifiedAt: string;
  ticketCount: number;
}

@Injectable()
export class EpicsService {
  constructor(
    @InjectRepository(Epic)
    private readonly epics: Repository<Epic>,
    @InjectRepository(Team)
    private readonly teams: Repository<Team>,
  ) {}

  async findByTeam(teamId: string): Promise<EpicView[]> {
    const rows = await this.epics
      .createQueryBuilder('e')
      .leftJoin('e.tickets', 'tk')
      .select('e.id', 'id')
      .addSelect('e.teamId', 'teamId')
      .addSelect('e.title', 'title')
      .addSelect('e.description', 'description')
      .addSelect('e.createdAt', 'createdAt')
      .addSelect('e.modifiedAt', 'modifiedAt')
      .addSelect('COUNT(tk.id)', 'ticketCount')
      .where('e.teamId = :teamId', { teamId })
      .groupBy('e.id')
      .orderBy('e.createdAt', 'ASC')
      .getRawMany<{
        id: string;
        teamId: string;
        title: string;
        description: string | null;
        createdAt: Date;
        modifiedAt: Date;
        ticketCount: string;
      }>();

    return rows.map((r) => ({
      id: r.id,
      teamId: r.teamId,
      title: r.title,
      description: r.description,
      createdAt: new Date(r.createdAt).toISOString(),
      modifiedAt: new Date(r.modifiedAt).toISOString(),
      ticketCount: parseInt(r.ticketCount, 10),
    }));
  }

  async create(
    teamId: string,
    title: string,
    description?: string,
  ): Promise<EpicView> {
    const team = await this.teams.findOne({ where: { id: teamId } });
    if (!team) throw new NotFoundException('Team not found.');

    const epic = await this.epics.save(
      this.epics.create({
        teamId,
        title,
        description: description && description.length > 0 ? description : null,
      }),
    );
    return this.toView(epic, 0);
  }

  async update(
    id: string,
    title: string,
    description?: string,
  ): Promise<EpicView> {
    const epic = await this.epics.findOne({ where: { id } });
    if (!epic) throw new NotFoundException('Epic not found.');

    epic.title = title;
    epic.description =
      description && description.length > 0 ? description : null;
    await this.epics.save(epic);

    return this.toView(epic, await this.ticketCount(id));
  }

  async remove(id: string): Promise<void> {
    const epic = await this.epics.findOne({ where: { id } });
    if (!epic) throw new NotFoundException('Epic not found.');

    if ((await this.ticketCount(id)) > 0) {
      throw new ConflictException(
        'Tickets still reference this epic. Reassign or remove them first.',
      );
    }
    await this.epics.delete({ id });
  }

  private async ticketCount(id: string): Promise<number> {
    const row = await this.epics
      .createQueryBuilder('e')
      .leftJoin('e.tickets', 'tk')
      .select('COUNT(tk.id)', 'ticketCount')
      .where('e.id = :id', { id })
      .groupBy('e.id')
      .getRawOne<{ ticketCount: string }>();
    return row ? parseInt(row.ticketCount, 10) : 0;
  }

  private toView(epic: Epic, ticketCount: number): EpicView {
    return {
      id: epic.id,
      teamId: epic.teamId,
      title: epic.title,
      description: epic.description,
      createdAt: epic.createdAt.toISOString(),
      modifiedAt: epic.modifiedAt.toISOString(),
      ticketCount,
    };
  }
}
