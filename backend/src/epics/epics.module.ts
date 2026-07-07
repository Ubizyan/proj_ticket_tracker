import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EpicsController } from './epics.controller';
import { EpicsService } from './epics.service';
import { Epic } from '../entities/epic.entity';
import { Team } from '../entities/team.entity';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [TypeOrmModule.forFeature([Epic, Team]), AuthModule],
  controllers: [EpicsController],
  providers: [EpicsService],
})
export class EpicsModule {}
