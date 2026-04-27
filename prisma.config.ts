import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: 'npx tsx prisma/seed.ts', // Seed command used by Prisma migrations
  },
  datasource: {
    url: process.env["DIRECT_URL"], 
  },
});
