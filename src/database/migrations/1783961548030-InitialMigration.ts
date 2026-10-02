import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialMigration1783961548030 implements MigrationInterface {
    name = 'InitialMigration1783961548030'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE \`webhook_entity\` (\`id\` int NOT NULL AUTO_INCREMENT, \`tenantId\` int NOT NULL, \`targetUrl\` varchar(255) NOT NULL, \`secret\` varchar(255) NOT NULL, \`isActive\` tinyint NOT NULL DEFAULT 1, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`ALTER TABLE \`api_keys\` ADD \`type\` enum ('test', 'live') NOT NULL DEFAULT 'test'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`api_keys\` DROP COLUMN \`type\``);
        await queryRunner.query(`DROP TABLE \`webhook_entity\``);
    }

}
