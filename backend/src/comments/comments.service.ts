import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Comment } from '../entities/comment.entity';
import { Ticket } from '../entities/ticket.entity';

export interface CommentView {
  id: string;
  ticketId: string;
  authorId: string;
  authorEmail: string | null;
  body: string;
  createdAt: string;
}

@Injectable()
export class CommentsService {
  constructor(
    @InjectRepository(Comment)
    private readonly comments: Repository<Comment>,
    @InjectRepository(Ticket)
    private readonly tickets: Repository<Ticket>,
  ) {}

  async findForTicket(ticketId: string): Promise<CommentView[]> {
    await this.assertTicketExists(ticketId);
    const rows = await this.comments.find({
      where: { ticketId },
      relations: { author: true },
      order: { createdAt: 'ASC' }, // oldest first
    });
    return rows.map((c) => this.toView(c));
  }

  async create(
    ticketId: string,
    authorId: string,
    body: string,
  ): Promise<CommentView> {
    await this.assertTicketExists(ticketId);

    // Deliberately only touches the comments table. The ticket row — and thus
    // its modified_at and board ordering — is left untouched.
    const comment = await this.comments.save(
      this.comments.create({ ticketId, authorId, body }),
    );
    const withAuthor = await this.comments.findOneOrFail({
      where: { id: comment.id },
      relations: { author: true },
    });
    return this.toView(withAuthor);
  }

  private async assertTicketExists(ticketId: string): Promise<void> {
    const ticket = await this.tickets.findOne({ where: { id: ticketId } });
    if (!ticket) throw new NotFoundException('Ticket not found.');
  }

  private toView(c: Comment): CommentView {
    return {
      id: c.id,
      ticketId: c.ticketId,
      authorId: c.authorId,
      authorEmail: c.author ? c.author.email : null,
      body: c.body,
      createdAt: c.createdAt.toISOString(),
    };
  }
}
