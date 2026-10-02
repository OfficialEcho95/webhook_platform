import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialMigration1784114316581 implements MigrationInterface {
    name = 'InitialMigration1784114316581'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX \`IDX_de16944a594388950fbb90545d\` ON \`destinations\``);
        await queryRunner.query(`ALTER TABLE \`destinations\` DROP COLUMN \`eventType\``);
        await queryRunner.query(`ALTER TABLE \`destinations\` ADD \`eventTypes\` json NOT NULL`);
        await queryRunner.query(`ALTER TABLE \`destinations\` ADD \`name\` varchar(255) NULL`);
        await queryRunner.query(`ALTER TABLE \`destinations\` ADD \`pausedAt\` timestamp NULL`);
        await queryRunner.query(`ALTER TABLE \`destinations\` CHANGE \`secret\` \`secret\` varchar(255) NOT NULL`);
        await queryRunner.query(`CREATE INDEX \`IDX_c93ea4168e8b44915ef65fd375\` ON \`destinations\` (\`tenantId\`)`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX \`IDX_c93ea4168e8b44915ef65fd375\` ON \`destinations\``);
        await queryRunner.query(`ALTER TABLE \`destinations\` CHANGE \`secret\` \`secret\` varchar(255) NULL`);
        await queryRunner.query(`ALTER TABLE \`destinations\` DROP COLUMN \`pausedAt\``);
        await queryRunner.query(`ALTER TABLE \`destinations\` DROP COLUMN \`name\``);
        await queryRunner.query(`ALTER TABLE \`destinations\` DROP COLUMN \`eventTypes\``);
        await queryRunner.query(`ALTER TABLE \`destinations\` ADD \`eventType\` varchar(255) NOT NULL`);
        await queryRunner.query(`CREATE INDEX \`IDX_de16944a594388950fbb90545d\` ON \`destinations\` (\`tenantId\`, \`eventType\`)`);
    }

}
