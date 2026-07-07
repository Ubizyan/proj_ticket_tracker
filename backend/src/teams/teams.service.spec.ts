import { ConflictException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { TeamsService } from './teams.service';
import { Team } from '../entities/team.entity';

function chainableQb(rawOne: unknown) {
  const qb: Record<string, jest.Mock> = {};
  for (const m of [
    'leftJoin',
    'select',
    'addSelect',
    'where',
    'groupBy',
    'orderBy',
  ]) {
    qb[m] = jest.fn(() => qb);
  }
  qb.getRawOne = jest.fn().mockResolvedValue(rawOne);
  qb.getRawMany = jest.fn().mockResolvedValue([]);
  return qb;
}

describe('TeamsService (business rule: 409 on non-empty delete)', () => {
  it('refuses to delete a team that still has tickets or epics', async () => {
    const repo = {
      findOne: jest.fn().mockResolvedValue({ id: 'team-1', name: 'Payments' }),
      delete: jest.fn(),
      createQueryBuilder: jest.fn(() =>
        chainableQb({ ticketCount: '3', epicCount: '0' }),
      ),
    };
    const service = new TeamsService(repo as unknown as Repository<Team>);

    await expect(service.remove('team-1')).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(repo.delete).not.toHaveBeenCalled();
  });

  it('deletes an empty team', async () => {
    const repo = {
      findOne: jest.fn().mockResolvedValue({ id: 'team-2', name: 'Empty' }),
      delete: jest.fn().mockResolvedValue({ affected: 1 }),
      createQueryBuilder: jest.fn(() =>
        chainableQb({ ticketCount: '0', epicCount: '0' }),
      ),
    };
    const service = new TeamsService(repo as unknown as Repository<Team>);

    await service.remove('team-2');
    expect(repo.delete).toHaveBeenCalledWith({ id: 'team-2' });
  });
});
