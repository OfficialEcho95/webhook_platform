import { faker } from "@faker-js/faker"; 

export const eventTypes = [
  'TENANT.CREATED',
  'TENANT.USER_ADDED',
  'ORDER.CREATED',
  'ORDER.UPDATED',
  'PAYMENT.SUCCESS',
];

export function companyName(): string {
    return faker.company.name();
}

export function phone(): string {
    return faker.string.numeric(11)
}

export function slug(name: string): string {
    return (
        name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-') +
        '-' + 
        faker.string.alphanumeric(5).toLowerCase()
    );
}

export function webhookUrl(name: string): string {
    return `https://${slug(name)}.test/webhooks`;
}