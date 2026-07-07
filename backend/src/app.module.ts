import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import configuration, { AppConfig } from './config/configuration';
import { entities } from './database/data-source';
import { AuthModule } from './auth/auth.module';
import { TeamsModule } from './teams/teams.module';
import { EpicsModule } from './epics/epics.module';
import { TicketsModule } from './tickets/tickets.module';
import { CommentsModule } from './comments/comments.module';
import { MailModule } from './mail/mail.module';
import { HealthController } from './health/health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<AppConfig, true>) => {
        const db = config.get('database', { infer: true });
        return {
          type: 'postgres',
          host: db.host,
          port: db.port,
          username: db.username,
          password: db.password,
          database: db.database,
          entities,
          synchronize: false,
          migrationsRun: false,
        };
      },
    }),
    MailModule,
    AuthModule,
    TeamsModule,
    EpicsModule,
    TicketsModule,
    CommentsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
