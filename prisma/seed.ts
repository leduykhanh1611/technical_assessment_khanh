import { PrismaClient } from '@prisma/client';
import { ulid } from 'ulid';

const prisma = new PrismaClient();

async function main() {
    console.log('🌱 Seeding database...\n');

    // Sample webhook events
    const events = [
        {
            id: ulid(),
            source: 'github',
            event: 'push',
            payload: JSON.stringify({
                ref: 'refs/heads/main',
                repository: { name: 'my-project', full_name: 'user/my-project' },
                commits: [{ message: 'Initial commit', sha: 'abc123' }],
            }),
            uniqueKey: `github:seed-push-${Date.now()}`,
        },
        {
            id: ulid(),
            source: 'github',
            event: 'pull_request',
            payload: JSON.stringify({
                action: 'opened',
                number: 42,
                title: 'Add new feature',
            }),
            uniqueKey: `github:seed-pr-${Date.now()}`,
        },
        {
            id: ulid(),
            source: 'stripe',
            event: 'payment.succeeded',
            payload: JSON.stringify({
                id: 'pi_123456789',
                amount: 5000,
                currency: 'usd',
                customer: 'cus_abc123',
            }),
            uniqueKey: `stripe:seed-payment-${Date.now()}`,
        },
        {
            id: ulid(),
            source: 'stripe',
            event: 'invoice.paid',
            payload: JSON.stringify({
                id: 'in_987654321',
                amount_paid: 9900,
                customer_email: 'customer@example.com',
            }),
            uniqueKey: `stripe:seed-invoice-${Date.now()}`,
        },
        {
            id: ulid(),
            source: 'slack',
            event: 'message.posted',
            payload: JSON.stringify({
                channel: '#general',
                user: 'U12345',
                text: 'Hello from webhook!',
            }),
            uniqueKey: `slack:seed-message-${Date.now()}`,
        },
    ];

    // Insert events
    for (const event of events) {
        const created = await prisma.webhookEvent.create({
            data: event,
        });
        console.log(`✅ Created: ${created.source}/${created.event} (${created.id})`);
    }

    // Show count
    const count = await prisma.webhookEvent.count();
    console.log(`\n📊 Total events in database: ${count}`);
}

main()
    .catch((e) => {
        console.error('❌ Seed failed:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
