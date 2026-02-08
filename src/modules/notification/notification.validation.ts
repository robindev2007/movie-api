import { z } from 'zod';

const create = z.object({
  body: z.object({
    // add fields
  }),
});

const update = z.object({
  body: z.object({
    // add fields
  }),
});

export const NotificationValidation = { create, update };
