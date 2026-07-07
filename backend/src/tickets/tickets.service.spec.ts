import { BadRequestException } from '@nestjs/common';
import { ObjectLiteral, Repository } from 'typeorm';
import { TicketsService } from './tickets.service';
import { Ticket } from '../entities/ticket.entity';
import { Team } from '../entities/team.entity';
import { Epic } from '../entities/epic.entity';

type MockRepo<T extends ObjectLiteral> = Partial<
  Record<keyof Repository<T>, jest.Mock>
>;

function mockRepo<T extends ObjectLiteral>(): MockRepo<T> {
  return {
    findOne: jest.fn(),
    findOneOrFail: jest.fn(),
    save: jest.fn(),
    create: jest.fn((x) => x),
    delete: jest.fn(),
    createQueryBuilder: jest.fn(),
  };
}

describe('TicketsService (business flow)', () => {
  let service: TicketsService;
  let tickets: MockRepo<Ticket>;
  let teams: MockRepo<Team>;
  let epics: MockRepo<Epic>;

  const baseTicket = (): Ticket =>
    ({
      id: 'tk-1',
      teamId: 'team-1',
      type: 'bug',
      state: 'new',
      epicId: null,
      title: 'Original title',
      body: 'Original body',
      createdById: 'user-1',
      createdAt: new Date('2020-01-01T00:00:00Z'),
      modifiedAt: new Date('2020-01-01T00:00:00Z'),
    }) as Ticket;

  beforeEach(() => {
    tickets = mockRepo<Ticket>();
    teams = mockRepo<Team>();
    epics = mockRepo<Epic>();
    service = new TicketsService(
      tickets as unknown as Repository<Ticket>,
      teams as unknown as Repository<Team>,
      epics as unknown as Repository<Epic>,
    );
  });

  it('creates a ticket in state "new" with the authoring user', async () => {
    teams.findOne!.mockResolvedValue({ id: 'team-1' });
    const saved = { ...baseTicket(), id: 'tk-new' };
    tickets.save!.mockResolvedValue(saved);
    tickets.findOne!.mockResolvedValue(saved); // used to build the view

    const view = await service.create('user-1', {
      teamId: 'team-1',
      type: 'feature',
      title: 'A feature',
      body: 'Details',
      epicId: null,
    });

    const savedArg = tickets.save!.mock.calls[0][0];
    expect(savedArg.state).toBe('new');
    expect(savedArg.createdById).toBe('user-1');
    expect(view.id).toBe('tk-new');
  });

  it('advances modified_at when a field actually changes', async () => {
    const ticket = baseTicket();
    tickets.findOne!.mockResolvedValue(ticket);
    tickets.save!.mockResolvedValue(ticket);

    await service.update('tk-1', { state: 'in_progress' });

    const savedArg = tickets.save!.mock.calls[0][0] as Ticket;
    expect(savedArg.state).toBe('in_progress');
    expect(savedArg.modifiedAt.getTime()).toBeGreaterThan(
      new Date('2020-01-01T00:00:00Z').getTime(),
    );
  });

  it('does NOT save or advance modified_at when nothing changes', async () => {
    const ticket = baseTicket();
    tickets.findOne!.mockResolvedValue(ticket);

    await service.update('tk-1', {
      title: 'Original title',
      body: 'Original body',
      type: 'bug',
      state: 'new',
    });

    expect(tickets.save).not.toHaveBeenCalled();
  });

  it('rejects attaching an epic from a different team', async () => {
    const ticket = baseTicket(); // team-1
    tickets.findOne!.mockResolvedValue(ticket);
    epics.findOne!.mockResolvedValue({ id: 'epic-x', teamId: 'team-2' });

    await expect(
      service.update('tk-1', { epicId: 'epic-x' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(tickets.save).not.toHaveBeenCalled();
  });
});
