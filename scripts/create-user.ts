import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import bcrypt from "bcryptjs";

function mustEnv(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`${name} is not set`);
  return v;
}

const pool = new Pool({ connectionString: mustEnv("DATABASE_URL") });
const adapter = new PrismaPg(pool);

// ★ Prisma 7: adapter を渡して生成する
const prisma = new PrismaClient({ adapter });

async function main() {
  const email = process.argv[2];
  const password = process.argv[3];

  if (!email || !password) {
    console.error("Usage: tsx scripts/create-user.ts <email> <password>");
    process.exit(1);
  }

  const hashedPassword = await bcrypt.hash(password, 12);

const user = await prisma.user.upsert({
  where: { email },
  update: {
    password: hashedPassword,
    // passwordHash が model に無い or 任意なら消してOK
    // passwordHash: hashedPassword,
  },
  create: {
    email,
    password: hashedPassword,
    // passwordHash があるなら必要に応じて
    // passwordHash: hashedPassword,
  },
});

  console.log("OK:", { id: user.id, email: user.email });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });

