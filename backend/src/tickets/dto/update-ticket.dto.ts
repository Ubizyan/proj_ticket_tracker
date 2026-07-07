import { Transform } from 'class-transformer';
import {
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';
import {
  TICKET_STATES,
  TICKET_TYPES,
  type TicketState,
  type TicketType,
} from '../../entities/ticket.entity';

// Every field is optional. Presence of a field means "change it"; absence
// means "leave as-is". epicId may be null to detach the epic.
export class UpdateTicketDto {
  @IsOptional()
  @IsUUID('4', { message: 'A valid team is required.' })
  teamId?: string;

  @IsOptional()
  @IsIn([...TICKET_TYPES], { message: 'Type must be bug, feature, or fix.' })
  type?: TicketType;

  @IsOptional()
  @IsIn([...TICKET_STATES], { message: 'Invalid state value.' })
  state?: TicketState;

  @IsOptional()
  @IsUUID('4')
  epicId?: string | null;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: 'Title must not be empty.' })
  title?: string;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: 'Body must not be empty.' })
  body?: string;
}
