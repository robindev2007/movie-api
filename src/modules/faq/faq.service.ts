import { prisma } from "@/core/database";
import AppError from "@/core/errors/AppError";
import { HTTP_STATUS_CODES } from "@/shared/constants";
import type { FaqInputType } from "./faq.validation";

const createFaq = async (payload: FaqInputType["createPayload"]) => {
  return await prisma.faq.create({ data: { ...payload } });
};

const updateFaq = async (
  faqId: string,
  payload: FaqInputType["updatePayload"],
) => {
  const faq = await prisma.faq.findUnique({
    where: {
      id: faqId,
    },
  });

  if (!faq) {
    throw new AppError("FAQ not found", HTTP_STATUS_CODES.NOT_FOUND);
  }

  return await prisma.faq.update({
    where: {
      id: faq.id,
    },
    data: {
      question: payload.question,
      answer: payload.answer,
    },
  });
};

const getAllFaq = async () => {
  return await prisma.faq.findMany({
    where: {
      isDeleted: false,
    },
    select: {
      question: true,
      answer: true,
    },
  });
};

const deleteById = async (faqId: string) => {
  const faq = await prisma.user.findUnique({
    where: {
      id: faqId,
    },
    select: {
      isDeleted: true,
    },
  });

  if (faq?.isDeleted) {
    throw new AppError(
      "User already has been deleted once",
      HTTP_STATUS_CODES.NOT_ACCEPTABLE,
    );
  }

  return await prisma.faq.update({
    where: {
      id: faqId,
    },
    data: {
      isDeleted: true,
    },
  });
};

export const FaqService = {
  createFaq,
  updateFaq,
  getAllFaq,
  deleteById,
};
