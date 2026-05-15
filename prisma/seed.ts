import 'dotenv/config';
import { prisma } from '../src/lib/db';
import bcrypt from 'bcryptjs';

function generateRandomPhone() {
  return `09${Math.floor(Math.random() * 100000000).toString().padStart(8, '0')}`;
}

async function main() {
  console.log('Starting seed...');

  // 1. Admin User
  const adminEmail = 'admin@example.com';
  const adminPassword = 'password123';
  const hashedPassword = await bcrypt.hash(adminPassword, 10);

  let admin = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (!admin) {
    admin = await prisma.user.create({
      data: {
        email: adminEmail,
        name: 'Super Admin',
        passwordHash: hashedPassword,
        role: 'ADMIN',
      },
    });
    console.log(`✅ Admin user created: ${admin.email}`);
  } else {
    console.log(`✅ Admin user already exists: ${admin.email}`);
  }

  // 2. Clear existing test data
  await prisma.conversationMessage.deleteMany({});
  await prisma.conversation.deleteMany({});
  await prisma.sendRecord.deleteMany({});
  await prisma.sendRound.deleteMany({});
  await prisma.loopConfig.deleteMany({});
  await prisma.zaloAccount.deleteMany({});
  await prisma.messageTemplate.deleteMany({});
  await prisma.phoneContact.deleteMany({});
  console.log('✅ Cleared old test data');

  // 3. Zalo Accounts
  console.log('Seeding Zalo Accounts...');
  const { encrypt } = await import('../src/lib/encryption');
  const dummySession = encrypt(JSON.stringify({ cookie: 'dummy', imei: 'dummy', userAgent: 'dummy' }));

  const zaloAccounts = await Promise.all([
    prisma.zaloAccount.create({ data: { name: 'Zalo Hotline 1', phoneNumber: '0901111111', status: 'ACTIVE', dailyLimit: 50, sentToday: 12, sessionData: dummySession } }),
    prisma.zaloAccount.create({ data: { name: 'Zalo CSKH 2', phoneNumber: '0902222222', status: 'ACTIVE', dailyLimit: 100, sentToday: 5, sessionData: dummySession } }),
  ]);

  // 4. Message Templates
  console.log('Seeding Templates...');
  const templates = await Promise.all([
    prisma.messageTemplate.create({ data: { name: 'Chào mừng KH mới', content: 'Chào bạn, cảm ơn bạn đã quan tâm đến dịch vụ của chúng tôi. Nếu cần hỗ trợ, hãy nhắn lại nhé!', isActive: true, createdBy: admin.id } }),
    prisma.messageTemplate.create({ data: { name: 'Thông báo KM tháng 5', content: 'Siêu khuyến mãi tháng 5! Giảm giá 50% tất cả sản phẩm. Truy cập website ngay.', isActive: false, createdBy: admin.id } }),
  ]);

  // 5. Loop Config
  console.log('Seeding Loop Config...');
  await prisma.loopConfig.create({
    data: {
      intervalDays: 7,
      isActive: true,
      lastRunAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
      nextRunAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), // 5 days from now
    }
  });

  // 6. Phone Contacts (Generate 50)
  console.log('Seeding Contacts...');
  const contactsToCreate = Array.from({ length: 50 }).map((_, i) => ({
    phoneNumber: generateRandomPhone(),
    normalizedPhone: '',
    name: `Khách hàng ${i + 1}`,
    source: 'Seeder',
    zaloStatus: (i % 3 === 0 ? 'NOT_FOUND' : 'FOUND') as 'NOT_FOUND' | 'FOUND',
  }));

  const contacts = [];
  for (const c of contactsToCreate) {
    c.normalizedPhone = c.phoneNumber.replace(/^0/, '84');
    const contact = await prisma.phoneContact.create({ 
      data: {
        phoneNumber: c.phoneNumber,
        normalizedPhone: c.normalizedPhone,
        name: c.name,
        source: c.source,
        zaloStatus: c.zaloStatus,
      }
    });
    contacts.push(contact);
  }

  // 7. Send Rounds
  console.log('Seeding Send Rounds...');
  await prisma.sendRound.create({
    data: {
      roundNumber: 1,
      templateId: templates[0].id,
      status: 'COMPLETED',
      totalCount: 50,
      sentCount: 35,
      failedCount: 15,
      repliedCount: 5,
      startedAt: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000),
      completedAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
    }
  });

  const round2 = await prisma.sendRound.create({
    data: {
      roundNumber: 2,
      templateId: templates[0].id,
      status: 'RUNNING',
      totalCount: 50,
      sentCount: 20,
      startedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
    }
  });

  // 8. Send Records for Round 2
  console.log('Seeding Send Records...');
  for (let i = 0; i < 50; i++) {
    const isSent = i < 20;
    
    await prisma.sendRecord.create({
      data: {
        roundId: round2.id,
        phoneContactId: contacts[i].id,
        zaloAccountId: isSent ? zaloAccounts[0].id : null,
        status: isSent ? 'SENT' : 'PENDING',
        sentAt: isSent ? new Date() : null,
      }
    });

    // Simulate some replies for the sent records
    if (isSent && i % 4 === 0) {
      await prisma.sendRecord.update({
        where: { roundId_phoneContactId: { roundId: round2.id, phoneContactId: contacts[i].id } },
        data: { status: 'REPLIED', repliedAt: new Date() }
      });

      const conv = await prisma.conversation.create({
        data: {
          phoneContactId: contacts[i].id,
          roundId: round2.id,
          zaloAccountId: zaloAccounts[0].id,
          lastMessageAt: new Date(),
        }
      });
      await prisma.conversationMessage.create({
        data: {
          conversationId: conv.id,
          direction: 'INBOUND',
          senderType: 'CUSTOMER',
          content: 'Dạ vâng cảm ơn shop',
          sentAt: new Date(),
        }
      });
    }
  }

  console.log('✅ Seeding completed successfully!');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });