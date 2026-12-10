// Fills the database with every place on the map, plus your user.
// Run with: npx prisma db seed
// Safe to run again: it updates existing rows instead of duplicating them.

import "dotenv/config";
import { readFile } from "node:fs/promises";
import { PrismaPg } from "@prisma/adapter-pg";
import { Prisma, PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

async function main() {
  const places: Prisma.PlaceUncheckedCreateInput[] = JSON.parse(
    await readFile("prisma/data/places.json", "utf8"),
  );

  // Countries and territories first, so states can point at USA.
  places.sort((a, b) => Number(a.parentCode != null) - Number(b.parentCode != null));

  for (const place of places) {
    await prisma.place.upsert({
      where: { code: place.code },
      create: place,
      update: place,
    });
  }

  const email = process.env.SEED_USER_EMAIL ?? "me@example.com";
  await prisma.user.upsert({
    where: { email },
    create: { name: process.env.SEED_USER_NAME ?? "Andrew", email },
    update: {},
  });

  const total = await prisma.place.count();
  console.log(`Seeded ${total} places and user ${email}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
