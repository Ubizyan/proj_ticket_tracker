import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { Team } from '../entities/team.entity';

export interface TeamView {
  id: string;
  name: string;
  createdAt: string;
  modifiedAt: string;
  ticketCount: number;
  epicCount: number;
}

const PG_UNIQUE_VIOLATION = '23505';

@Injectable()
export class TeamsService {
  constructor(
    @InjectRepository(Team)
    private readonly teams: Repository<Team>,
  ) {}

  async findAll(): Promise<TeamView[]> {
    const rows = await this.teams
      .createQueryBuilder('t')
      .leftJoin('t.tickets', 'tk')
      .leftJoin('t.epics', 'e')
      .select('t.id', 'id')
      .addSelect('t.name', 'name')
      .addSelect('t.createdAt', 'createdAt')
      .addSelect('t.modifiedAt', 'modifiedAt')
      .addSelect('COUNT(DISTINCT tk.id)', 'ticketCount')
      .addSelect('COUNT(DISTINCT e.id)', 'epicCount')
      .groupBy('t.id')
      .orderBy('t.createdAt', 'ASC')
      .getRawMany<{
        id: string;
        name: string;
        createdAt: Date;
        modifiedAt: Date;
        ticketCount: string;
        epicCount: string;
      }>();

    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      createdAt: new Date(r.createdAt).toISOString(),
      modifiedAt: new Date(r.modifiedAt).toISOString(),
      ticketCount: parseInt(r.ticketCount, 10),
      epicCount: parseInt(r.epicCount, 10),
    }));
  }

  async create(name: string): Promise<TeamView> {
    try {
      const team = await this.teams.save(this.teams.create({ name }));
      return this.toView(team, 0, 0);
    } catch (err) {
      throw this.mapUniqueViolation(err);
    }
  }

  async rename(id: string, name: string): Promise<TeamView> {
    const team = await this.teams.findOne({ where: { id } });
    if (!team) throw new NotFoundException('Team not found.');

    team.name = name;
    try {
      await this.teams.save(team);
    } catch (err) {
      throw this.mapUniqueViolation(err);
    }
    return this.findOneView(id);
  }

  async remove(id: string): Promise<void> {
    const team = await this.teams.findOne({ where: { id } });
    if (!team) throw new NotFoundException('Team not found.');

    const counts = await this.counts(id);
    if (counts.ticketCount > 0 || counts.epicCount > 0) {
      throw new ConflictException(
        'This team still contains tickets or epics. Remove them first.',
      );
    }
    await this.teams.delete({ id });
  }

  private async counts(id: string): Promise<{ ticketCount: number; epicCount: number }> {
    const row = await this.teams
      .createQueryBuilder('t')
      .leftJoin('t.tickets', 'tk')
      .leftJoin('t.epics', 'e')
      .select('COUNT(DISTINCT tk.id)', 'ticketCount')
      .addSelect('COUNT(DISTINCT e.id)', 'epicCount')
      .where('t.id = :id', { id })
      .groupBy('t.id')
      .getRawOne<{ ticketCount: string; epicCount: string }>();
    return {
      ticketCount: row ? parseInt(row.ticketCount, 10) : 0,
      epicCount: row ? parseInt(row.epicCount, 10) : 0,
    };
  }

  private async findOneView(id: string): Promise<TeamView> {
    const team = await this.teams.findOneOrFail({ where: { id } });
    const c = await this.counts(id);
    return this.toView(team, c.ticketCount, c.epicCount);
  }

  private toView(team: Team, ticketCount: number, epicCount: number): TeamView {
    return {
      id: team.id,
      name: team.name,
      createdAt: team.createdAt.toISOString(),
      modifiedAt: team.modifiedAt.toISOString(),
      ticketCount,
      epicCount,
    };
  }

  private mapUniqueViolation(err: unknown): Error {
    if (
      err instanceof QueryFailedError &&
      (err as QueryFailedError & { code?: string }).code === PG_UNIQUE_VIOLATION
    ) {
      return new ConflictException('A team with this name already exists.');
    }
    return err as Error;
  }
}
