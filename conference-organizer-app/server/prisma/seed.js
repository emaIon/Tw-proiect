import pkg from "@prisma/client";
const { PrismaClient } = pkg;

import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const password = await bcrypt.hash("password123", 10);

  const users = [
    { name: "Organizer One", email: "org1@example.com", role: "ORGANIZER" },
    { name: "Reviewer One", email: "rev1@example.com", role: "REVIEWER" },
    { name: "Reviewer Two", email: "rev2@example.com", role: "REVIEWER" },
    { name: "Author One", email: "author1@example.com", role: "AUTHOR" },
  ];

  for (const u of users) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: { ...u, passwordHash: password },
    });
  }

  const organizer = await prisma.user.findUnique({ where: { email: "org1@example.com" } });
  const rev1 = await prisma.user.findUnique({ where: { email: "rev1@example.com" } });
  const rev2 = await prisma.user.findUnique({ where: { email: "rev2@example.com" } });

  const existing = await prisma.conference.findFirst({ where: { acronym: "DEMO2026" } });

  if (!existing && organizer) {
    const conf = await prisma.conference.create({
      data: {
        title: "Demo Conference on Web Engineering",
        acronym: "DEMO2026",
        location: "Bucharest",
        startDate: new Date("2026-05-20T09:00:00.000Z"),
        endDate: new Date("2026-05-22T17:00:00.000Z"),
        submissionDeadline: new Date("2026-03-31T23:59:59.000Z"),
        organizerId: organizer.id,
      },
    });

    if (rev1 && rev2) {
      await prisma.conferenceReviewer.createMany({
        data: [
          { conferenceId: conf.id, reviewerId: rev1.id },
          { conferenceId: conf.id, reviewerId: rev2.id },
        ],
        skipDuplicates: true,
      });
    }
  }

  console.log("Seed completed.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
