import { prisma } from "@/core/database";
import { executePaginatedQuery } from "@/core/database/builders/queryBuilder";
import AppError from "@/core/errors/AppError";
import type { UserSelect, UserWhereInput } from "@/prisma/generated/models";
import { StorageProvider } from "@/providers/storage/storage.provider";
import { HTTP_STATUS_CODES } from "@/shared/constants";
import type { JwtUser } from "@/shared/types/express";
import type { Request } from "express";
import type { UserInputType } from "./user.validation";

const updateProfile = async (
  userId: string,
  payload: UserInputType["updateProfilePayload"],
  profileImageFile?: Express.Multer.File,
) => {
  const user = await prisma.user.findUnique({
    where: {
      id: userId,
    },
    select: {
      profileImage: true,
    },
  });

  if (!user) {
    throw new AppError("User not found", HTTP_STATUS_CODES.NOT_FOUND);
  }

  if (profileImageFile) {
    (payload as any).profileImage = StorageProvider.replace(
      profileImageFile,
      user?.profileImage,
    );
  }

  return await prisma.user.update({
    where: {
      id: userId,
    },
    data: {
      ...payload,
    },
    select: {
      id: true,
      profileImage: true,
      firstName: true,
      lastName: true,
      email: true,
      role: true,
    },
  });
};

const getAllUsers = async (req: Request) => {
  return executePaginatedQuery<UserSelect, UserWhereInput>(req, prisma.user, {
    searchFields: ["firstName", "lastName", "email", "phone"],
    customFilters(req, where) {
      where.OR = [
        {
          id: req.user!.id,
        },
      ];
    },
  });
};

const getUserById = async (userId: string, currentUser: JwtUser) => {
  const result = await prisma.user.findUnique({
    where: {
      id: userId,
    },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
      profileImage: true,
      location_lat: true,
      location_lng: true,
      isAccountVerified: true,
      isDeleted: true,
      role: true,

      providerProfile: {
        select: {
          availableDays: {
            where: {
              isActive: true,
            },
            select: {
              isActive: true,
              id: true,
              day: true,
              timeSlots: {
                select: {
                  id: true,
                  startTime: true,
                  endTime: true,
                },
              },
            },
          },
          businessName: true,
          description: true,
          vatNumber: true,
        },
      },
      _count: {
        select: {
          pets: true,
        },
      },
    },
  });
  if (!result)
    throw new AppError("User not found", HTTP_STATUS_CODES.NOT_FOUND);
  return result;
};

const getMe = async (userId?: string) => {
  return await prisma.user.findUnique({
    where: {
      id: userId,
    },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
      profileImage: true,
      location_lat: true,
      location_lng: true,
      isAccountVerified: true,
      role: true,
      _count: {
        select: {
          pets: true,
        },
      },
    },
  });
};

const deleteMyself = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: {
      id: userId,
    },
    select: {
      isDeleted: true,
    },
  });

  if (user?.isDeleted) {
    throw new AppError(
      "User already has been deleted once",
      HTTP_STATUS_CODES.NOT_ACCEPTABLE,
    );
  }

  return await prisma.user.update({
    where: {
      id: userId,
    },
    data: {
      isDeleted: true,
    },
  });
};

const updateAvailability = async (
  userId: string,
  payload: UserInputType["updateAvailabilityPayload"],
) => {
  // 1. Verify the provider profile exists for this user
  const profile = await prisma.providerProfile.findUnique({
    where: { userId },
    select: { id: true },
  });

  if (!profile) {
    throw new AppError(
      "Provider profile not found",
      HTTP_STATUS_CODES.NOT_FOUND,
    );
  }

  // 2. Execute transaction to update schedule
  return await prisma.$transaction(async (tx) => {
    const updatedDays = [];

    for (const dayData of payload.availableDays) {
      // Upsert the AvailableDay (Update if exists, Create if not)
      const dayRecord = await tx.availableDay.upsert({
        where: {
          // Prisma expects the composite key here
          providerProfileId_day: {
            providerProfileId: profile.id,
            day: dayData.day,
          },
        },
        update: {
          isActive: dayData.isActive,
          isAvailableFullDay: dayData.isAvailableFullDay,
        },
        create: {
          day: dayData.day,
          isActive: dayData.isActive,
          isAvailableFullDay: dayData.isAvailableFullDay,
          providerProfileId: profile.id,
        },
      });

      // 3. Clear existing slots for this day to replace them with new ones
      await tx.timeSlot.deleteMany({
        where: { availableDayId: dayRecord.id },
      });

      // 4. Create new slots if not full day and day is active
      if (
        !dayData.isAvailableFullDay &&
        dayData.isActive &&
        dayData.timeSlots.length > 0
      ) {
        await tx.timeSlot.createMany({
          data: dayData.timeSlots.map((slot) => ({
            startTime: slot.startTime,
            endTime: slot.endTime,
            availableDayId: dayRecord.id,
          })),
        });
      }

      updatedDays.push(dayRecord);
    }

    return updatedDays;
  });
};

export const UserService = {
  getMe,
  getAllUsers,
  getUserById,
  deleteMyself,
  updateProfile,
  updateAvailability,
};
