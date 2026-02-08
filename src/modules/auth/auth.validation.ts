import z from "zod";

const loginWithOtp = z.object({
  body: z.object({
    email: z.email("Invalid email address"),
    password: z.string().min(6, "Password must be 6 characters long"),
    fcmToken: z.string().optional(),
  }),
});

//#region signup
const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

const timeSlotSchema = z
  .object({
    startTime: z.string().regex(timeRegex, "Invalid start time format"),
    endTime: z.string().regex(timeRegex, "Invalid end time format"),
  })
  .refine((data) => data.startTime < data.endTime, {
    message: "End time must be after start time",
    path: ["endTime"],
  });

const availableDaySchema = z.object({
  isActive: z.boolean().default(true),
  isAvailableFullDay: z.boolean().default(false),
  timeSlots: z.array(timeSlotSchema).optional(),
});

export const signUpWithOtp = z.object({
  body: z
    .object({
      email: z.email("Invalid email address"),
      firstName: z.string().min(1, "First name is required"),
      lastName: z.string().min(1, "Last name is required"),
      city: z.string().optional(),
      location_lat: z.number().optional(),
      location_lng: z.number().optional(),
      password: z
        .string()
        .min(6, "Password must be at least 6 characters long"),
      isProvider: z.boolean(),
      businessName: z.string().optional(),
      postalCode: z
        .string()
        .optional()
        .refine(
          (val) => !val || /^\d{5}$/.test(val),
          "Invalid Italian postal code. Must be exactly 5 digits.",
        ),
      vatNumber: z.string().optional(),
      availableDays: z.array(availableDaySchema).optional(),
      startTime: z
        .string()
        .regex(timeRegex, "Invalid format (HH:mm)")
        .optional(),
      endTime: z.string().regex(timeRegex, "Invalid format (HH:mm)").optional(),
    })
    .superRefine((data, ctx) => {
      // 2. Logic for Providers
      if (data.isProvider) {
        const requiredFields: (keyof typeof data)[] = [
          "businessName",
          "postalCode",
          "vatNumber",
          "startTime",
          "endTime",
        ];

        // Check required strings/fields
        requiredFields.forEach((field) => {
          if (!data[field]) {
            ctx.addIssue({
              code: "custom",
              message: `${field} is required for providers`,
              path: [field],
            });
          }
        });

        // Specific check for availableDays array
        if (!data.availableDays || data.availableDays.length === 0) {
          ctx.addIssue({
            code: "custom",
            message: "At least one available day is required for providers",
            path: ["availableDays"],
          });
        } else {
          // New: Check each active day for time slots
          data.availableDays.forEach((dayEntry, index) => {
            if (dayEntry.isActive && !dayEntry.isAvailableFullDay) {
              if (!dayEntry.timeSlots || dayEntry.timeSlots.length === 0) {
                ctx.addIssue({
                  code: "custom",
                  message: `At least one time slot is required for this day`,
                  path: ["availableDays", index, "timeSlots"],
                });
              }
            }
          });
        }

        // Logic check: Global Start must be before Global End
        if (data.startTime && data.endTime && data.startTime >= data.endTime) {
          ctx.addIssue({
            code: "custom",
            message: "Global start time must be before end time",
            path: ["startTime"],
          });
        }
      }
    }),
});

//#endregion

const verifyOtp = z.object({
  body: z.object({
    email: z.email("Invalid email address"),
    otp: z.string().length(4, "OTP must be 4 characters long"),
  }),
});
const forgotPass = z.object({
  body: z.object({
    email: z.email("Invalid email address"),
  }),
});

const resetPass = z.object({
  body: z.object({
    password: z.string().length(6, "Password must be 6 characters long"),
  }),
});

const changePassword = z.object({
  body: z.object({
    oldPassword: z.string().length(6, "Old password must be 6 characters long"),
    newPassword: z.string().length(6, "New password must be 6 characters long"),
  }),
});
const logout = z.object({
  body: z.object({
    fcmToken: z.string().min(1, "Token is missing").optional(),
  }),
});

export const AuthValidation = {
  loginWithOtp,
  signUpWithOtp,
  verifyOtp,
  forgotPass,
  resetPass,
  changePassword,
  logout,
};

export type AuthInputType = {
  loginWithOtpPayload: z.infer<typeof loginWithOtp>["body"];
  signUpWithOtpPayload: z.infer<typeof signUpWithOtp>["body"];
  verifyOtpPayload: z.infer<typeof verifyOtp>["body"];
  forgotPassPayload: z.infer<typeof forgotPass>["body"];
  resetPassPayload: z.infer<typeof resetPass>["body"];
  changePasswordPayload: z.infer<typeof changePassword>["body"];
  logoutPayload: z.infer<typeof logout>["body"];
};
