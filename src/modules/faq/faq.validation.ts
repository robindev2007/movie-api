import { z } from "zod";

const create = z.object({
  body: z.object({
    question: z.string().min(1, "Too short question"),
    answer: z.string().min(1, "Too short answer"),
  }),
});

const update = z.object({
  body: z.object({
    question: z.string().min(1, "Too short question").optional(),
    answer: z.string().min(1, "Too short answer").optional(),
  }),
});

export const faqValidation = {
  create,
  update,
};

export type FaqInputType = {
  createPayload: z.infer<typeof create>["body"];
  updatePayload: z.infer<typeof update>["body"];
};
