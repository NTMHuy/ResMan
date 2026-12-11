import "dotenv/config";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/prisma/client.js";
import * as bcrypt from "bcrypt";
import { writeFile } from "node:fs/promises";

const databaseUrl = process.env.DATABASE_URL;
const password = process.env.E2E_PASSWORD;
const tableCode = process.env.E2E_TABLE_CODE;

if (!databaseUrl || !password || !tableCode) {
  throw new Error("E2E_PASSWORD, E2E_TABLE_CODE and DATABASE_URL are required");
}
const requiredDatabaseUrl = databaseUrl;
const requiredPassword = password;
const requiredTableCode = tableCode;

const pool = new Pool({ connectionString: requiredDatabaseUrl });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

async function upsertUser(username: string, roleCode: string, passwordValue: string) {
  const role = await prisma.role.findUnique({ where: { code: roleCode } });
  if (!role) throw new Error(`Missing role ${roleCode}; run the normal seed first`);

  const passwordHash = await bcrypt.hash(passwordValue, 12);
  return prisma.user.upsert({
    where: { username },
    update: { passwordHash, roleId: role.id, isActive: true },
    create: { username, passwordHash, roleId: role.id },
  });
}

async function main() {
  const customer = await upsertUser("e2e_customer", "CUSTOMER", requiredPassword);
  await upsertUser("e2e_order_staff", "ORDER_STAFF", requiredPassword);
  await upsertUser("e2e_kitchen_staff", "KITCHEN_STAFF", requiredPassword);

  const table = await prisma.diningTable.create({
    data: {
      code: requiredTableCode,
      name: "E2E Test Table",
      capacity: 4,
      status: "AVAILABLE",
    },
  });

  await prisma.tableDevice.create({
    data: {
      diningTableId: table.id,
      userId: customer.id,
      deviceCode: `${requiredTableCode}-DEVICE`,
      deviceName: "E2E Test Tablet",
      isActive: true,
    },
  });

  const menuItem = await prisma.menuItem.findFirst({
    where: { isActive: true, availabilityStatus: "AVAILABLE", price: { not: null }, pricingType: "FIXED" },
    orderBy: { id: "asc" },
  });
  if (!menuItem) throw new Error("No orderable fixed-price menu item was found after seed");

  const fixtureFile = process.env.E2E_FIXTURE_FILE;
  if (fixtureFile) {
    await writeFile(fixtureFile, JSON.stringify({
      customerUsername: "e2e_customer",
      orderStaffUsername: "e2e_order_staff",
      kitchenUsername: "e2e_kitchen_staff",
      menuItemId: menuItem.id.toString(),
      tableCode: requiredTableCode,
    }, null, 2), "utf-8");
  }

  console.log(JSON.stringify({
    customerUsername: "e2e_customer",
    orderStaffUsername: "e2e_order_staff",
    kitchenUsername: "e2e_kitchen_staff",
    menuItemId: menuItem.id.toString(),
    tableCode: requiredTableCode,
  }));
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
