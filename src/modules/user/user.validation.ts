import { z } from "zod";

const updateProfile = z.object({
  body: z.object({
    firstName: z.string().min(1, "First name is required").optional(),
    lastName: z.string().min(1, "Last name is required").optional(),
    phone: z.string().min(8, "Enter a valid number").optional(),
  }),
});

const updateAvailability = z.object({
  body: z.object({
    availableDays: z.array(
      z.object({
        isActive: z.boolean(),
        isAvailableFullDay: z.boolean(),
        timeSlots: z.array(
          z.object({
            startTime: z
              .string()
              .regex(/^\d{2}:\d{2}$/, "Start time must be in HH:mm format"),
            endTime: z
              .string()
              .regex(/^\d{2}:\d{2}$/, "End time must be in HH:mm format"),
          }),
        ),
      }),
    ),
  }),
});

export const UserValidation = { updateProfile, updateAvailability };

// Export types

export type UserInputType = {
  updateProfilePayload: z.infer<typeof updateProfile>["body"];
  updateAvailabilityPayload: z.infer<typeof updateAvailability>["body"];
};
