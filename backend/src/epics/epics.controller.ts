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
import { EpicsService, EpicView } from './epics.service';
import { CreateEpicDto } from './dto/create-epic.dto';
import { UpdateEpicDto } from './dto/update-epic.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';

@Controller('epics')
@UseGuards(JwtAuthGuard)
export class EpicsController {
  constructor(private readonly epics: EpicsService) {}

  @Get()
  findByTeam(
    @Query('teamId', ParseUUIDPipe) teamId: string,
  ): Promise<EpicView[]> {
    return this.epics.findByTeam(teamId);
  }

  @Post()
  @HttpCode(201)
  create(@Body() dto: CreateEpicDto): Promise<EpicView> {
    return this.epics.create(dto.teamId, dto.title, dto.description);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateEpicDto,
  ): Promise<EpicView> {
    return this.epics.update(id, dto.title, dto.description);
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.epics.remove(id);
  }
}
