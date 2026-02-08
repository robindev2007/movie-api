import { config } from "@/config";
import { simpleLogger } from "@/core/logger";
import { AuthUtils } from "@/modules/auth/auth.utils";
import { USER_ROLE_ENUM } from "@/prisma/generated/enums";
import type { UserCreateInput } from "@/prisma/generated/models";
import { prisma } from "..";

export const seedDb = async () => {
  await seedSuperAdmin();
};

const seedSuperAdmin = async () => {
  const existing = await prisma.user.findFirst({
    where: {
      role: USER_ROLE_ENUM.SUPER_ADMIN,
    },
  });

  if (existing) {
    simpleLogger.warn(
      "Super admin already exists. Skipping seeding super admin.",
    );
    return;
  }

  const user = {
    email: config.admin.email,
    role: USER_ROLE_ENUM.SUPER_ADMIN,
    firstName: "Super",
    lastName: "Admin",
    city: "N/A",
  } as Omit<UserCreateInput, "passwordHashed">;

  const encode = await AuthUtils.password.hash(config.admin.password);

  await prisma.user.create({
    data: {
      ...user,
      passwordHashed: encode,
      isAccountVerified: true,
    },
  });
  simpleLogger.info("Super admin seeded successfully.");
  // log credentials
  simpleLogger.info(
    `Super admin credentials - Email: ${config.admin.email}, Password: ${config.admin.password}`,
  );
};
