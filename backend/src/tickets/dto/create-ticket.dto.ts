import { Transform } from 'class-transformer';
import {
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';
import { TICKET_TYPES, type TicketType } from '../../entities/ticket.entity';

export class CreateTicketDto {
  @IsUUID('4', { message: 'A valid team is required.' })
  teamId: string;

  @IsIn([...TICKET_TYPES], { message: 'Type must be bug, feature, or fix.' })
  type: TicketType;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: 'Title must not be empty.' })
  title: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: 'Body must not be empty.' })
  body: string;

  // Optional. Send a UUID to attach an epic, or null / omit for none.
  @IsOptional()
  @IsUUID('4')
  epicId?: string | null;
}
