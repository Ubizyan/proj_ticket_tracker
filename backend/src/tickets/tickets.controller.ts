import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { TicketsService, TicketView } from './tickets.service';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { UpdateTicketDto } from './dto/update-ticket.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import {
  CurrentUser,
  type AuthUser,
} from '../common/decorators/current-user.decorator';
import type { TicketType } from '../entities/ticket.entity';

@Controller('tickets')
@UseGuards(JwtAuthGuard)
export class TicketsController {
  constructor(private readonly tickets: TicketsService) {}

  @Get()
  findByTeam(
    @Query('teamId', ParseUUIDPipe) teamId: string,
    @Query('type') type?: TicketType,
    @Query('epicId') epicId?: string,
    @Query('q') q?: string,
  ): Promise<TicketView[]> {
    return this.tickets.findByTeam(teamId, { type, epicId, q });
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<TicketView> {
    return this.tickets.findOne(id);
  }

  @Post()
  @HttpCode(201)
  create(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateTicketDto,
  ): Promise<TicketView> {
    return this.tickets.create(user.id, {
      teamId: dto.teamId,
      type: dto.type,
      title: dto.title,
      body: dto.body,
      epicId: dto.epicId ?? null,
    });
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTicketDto,
  ): Promise<TicketView> {
    return this.tickets.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.tickets.remove(id);
  }
}
