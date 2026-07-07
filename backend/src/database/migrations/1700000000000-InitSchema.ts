import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitSchema1700000000000 implements MigrationInterface {
  name = 'InitSchema1700000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // gen_random_uuid() lives in pgcrypto on stock Postgres images.
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "pgcrypto"`);

    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "email" text NOT NULL,
        "password_hash" text NOT NULL,
        "email_verified" boolean NOT NULL DEFAULT false,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "modified_at" timestamptz NOT NULL DEFAULT now()
      )
    `);
    // Case-insensitive unique email.
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uq_users_email_lower" ON "users" (lower("email"))`,
    );

    await queryRunner.query(`
      CREATE TABLE "verification_tokens" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "token" text NOT NULL,
        "user_id" uuid NOT NULL,
        "expires_at" timestamptz NOT NULL,
        "used_at" timestamptz,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "fk_verification_tokens_user" FOREIGN KEY ("user_id")
          REFERENCES "users" ("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uq_verification_tokens_token" ON "verification_tokens" ("token")`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_verification_tokens_user" ON "verification_tokens" ("user_id")`,
    );

    await queryRunner.query(`
      CREATE TABLE "teams" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "name" text NOT NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "modified_at" timestamptz NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uq_teams_name_lower" ON "teams" (lower("name"))`,
    );

    await queryRunner.query(`
      CREATE TABLE "epics" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "team_id" uuid NOT NULL,
        "title" text NOT NULL,
        "description" text,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "modified_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "fk_epics_team" FOREIGN KEY ("team_id")
          REFERENCES "teams" ("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "idx_epics_team" ON "epics" ("team_id")`,
    );

    await queryRunner.query(
      `CREATE TYPE "ticket_type" AS ENUM ('bug', 'feature', 'fix')`,
    );
    await queryRunner.query(
      `CREATE TYPE "ticket_state" AS ENUM ('new', 'ready_for_implementation', 'in_progress', 'ready_for_acceptance', 'done')`,
    );

    await queryRunner.query(`
      CREATE TABLE "tickets" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "team_id" uuid NOT NULL,
        "type" "ticket_type" NOT NULL,
        "state" "ticket_state" NOT NULL DEFAULT 'new',
        "epic_id" uuid,
        "title" text NOT NULL,
        "body" text NOT NULL,
        "created_by" uuid NOT NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "modified_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "fk_tickets_team" FOREIGN KEY ("team_id")
          REFERENCES "teams" ("id") ON DELETE RESTRICT,
        CONSTRAINT "fk_tickets_epic" FOREIGN KEY ("epic_id")
          REFERENCES "epics" ("id") ON DELETE RESTRICT,
        CONSTRAINT "fk_tickets_created_by" FOREIGN KEY ("created_by")
          REFERENCES "users" ("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "idx_tickets_team" ON "tickets" ("team_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_tickets_epic" ON "tickets" ("epic_id")`,
    );
    // Board ordering: most recently modified first, scoped to a team.
    await queryRunner.query(
      `CREATE INDEX "idx_tickets_team_modified" ON "tickets" ("team_id", "modified_at" DESC)`,
    );

    await queryRunner.query(`
      CREATE TABLE "comments" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "ticket_id" uuid NOT NULL,
        "author_id" uuid NOT NULL,
        "body" text NOT NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "fk_comments_ticket" FOREIGN KEY ("ticket_id")
          REFERENCES "tickets" ("id") ON DELETE CASCADE,
        CONSTRAINT "fk_comments_author" FOREIGN KEY ("author_id")
          REFERENCES "users" ("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "idx_comments_ticket_created" ON "comments" ("ticket_id", "created_at" ASC)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "comments"`);
    await queryRunner.query(`DROP TABLE "tickets"`);
    await queryRunner.query(`DROP TYPE "ticket_state"`);
    await queryRunner.query(`DROP TYPE "ticket_type"`);
    await queryRunner.query(`DROP TABLE "epics"`);
    await queryRunner.query(`DROP TABLE "teams"`);
    await queryRunner.query(`DROP TABLE "verification_tokens"`);
    await queryRunner.query(`DROP TABLE "users"`);
  }
}
