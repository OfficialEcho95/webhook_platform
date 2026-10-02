import { MigrationInterface, QueryRunner } from "typeorm";

export class DropWebhookEntity1783940610467 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            DROP TABLE IF EXISTS webhook_entity;
            `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
    }

}
