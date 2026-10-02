import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialMigration1781099553905 implements MigrationInterface {
    name = 'InitialMigration1781099553905'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE \`event_failures\` (\`id\` int NOT NULL AUTO_INCREMENT, \`eventId\` varchar(255) NOT NULL, \`tenantId\` int NOT NULL, \`eventType\` varchar(255) NOT NULL, \`payload\` json NOT NULL, \`reason\` varchar(255) NOT NULL, \`failedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`ALTER TABLE \`events\` ADD \`version\` int NOT NULL DEFAULT '1'`);
        await queryRunner.query(`ALTER TABLE \`events\` ADD \`correlationId\` varchar(255) NULL`);
        await queryRunner.query(`ALTER TABLE \`events\` ADD \`idempotencyKey\` varchar(255) NULL`);
        await queryRunner.query(`ALTER TABLE \`events\` ADD UNIQUE INDEX \`IDX_326a8d8eaefd09a2021c5ddfc6\` (\`idempotencyKey\`)`);
        await queryRunner.query(`ALTER TABLE \`events\` ADD \`metadata\` json NULL`);
        await queryRunner.query(`ALTER TABLE \`events\` ADD \`fanoutCompleted\` tinyint NOT NULL DEFAULT 0`);
        await queryRunner.query(`ALTER TABLE \`deliveries\` ADD \`deadLetterAt\` timestamp NULL`);
        await queryRunner.query(`ALTER TABLE \`deliveries\` ADD \`deadLetterReason\` text NULL`);
        await queryRunner.query(`ALTER TABLE \`deliveries\` CHANGE \`status\` \`status\` enum ('pending', 'in_progress', 'success', 'retrying', 'failed', 'dead_letter') NOT NULL DEFAULT 'pending'`);
        await queryRunner.query(`CREATE INDEX \`IDX_cd2c98dd2b4216e70c4385669f\` ON \`events\` (\`correlationId\`)`);
        await queryRunner.query(`CREATE INDEX \`IDX_da41b24daa8662eef54c62e5a0\` ON \`events\` (\`eventType\`, \`createdAt\`)`);
        await queryRunner.query(`CREATE INDEX \`IDX_3d375031a99845fef688fbbaf8\` ON \`events\` (\`tenantId\`, \`createdAt\`)`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX \`IDX_3d375031a99845fef688fbbaf8\` ON \`events\``);
        await queryRunner.query(`DROP INDEX \`IDX_da41b24daa8662eef54c62e5a0\` ON \`events\``);
        await queryRunner.query(`DROP INDEX \`IDX_cd2c98dd2b4216e70c4385669f\` ON \`events\``);
        await queryRunner.query(`ALTER TABLE \`deliveries\` CHANGE \`status\` \`status\` enum ('pending', 'success', 'failed', 'retrying') NOT NULL DEFAULT 'pending'`);
        await queryRunner.query(`ALTER TABLE \`deliveries\` DROP COLUMN \`deadLetterReason\``);
        await queryRunner.query(`ALTER TABLE \`deliveries\` DROP COLUMN \`deadLetterAt\``);
        await queryRunner.query(`ALTER TABLE \`events\` DROP COLUMN \`fanoutCompleted\``);
        await queryRunner.query(`ALTER TABLE \`events\` DROP COLUMN \`metadata\``);
        await queryRunner.query(`ALTER TABLE \`events\` DROP INDEX \`IDX_326a8d8eaefd09a2021c5ddfc6\``);
        await queryRunner.query(`ALTER TABLE \`events\` DROP COLUMN \`idempotencyKey\``);
        await queryRunner.query(`ALTER TABLE \`events\` DROP COLUMN \`correlationId\``);
        await queryRunner.query(`ALTER TABLE \`events\` DROP COLUMN \`version\``);
        await queryRunner.query(`DROP TABLE \`event_failures\``);
    }

}
