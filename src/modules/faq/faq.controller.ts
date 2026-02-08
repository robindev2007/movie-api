import { HTTP_STATUS_CODES } from "@/shared/constants";
import handleController from "@/shared/utils/controller.utils";
import sendResponse from "@/shared/utils/response.utils";
import { FaqService } from "./faq.service";

const createFaq = handleController(async (req, res) => {
  const result = await FaqService.createFaq(req.body);

  sendResponse(res, {
    statusCode: HTTP_STATUS_CODES.CREATED,
    success: true,
    message: "Faq created successfully",
    data: result,
  });
});

const updateFaq = handleController(async (req, res) => {
  const result = await FaqService.updateFaq(req.params.id as string, req.body);
  sendResponse(res, {
    statusCode: HTTP_STATUS_CODES.CREATED,
    success: true,
    message: "Faq updated successfully",
    data: result,
  });
});

const getAllFaq = handleController(async (req, res) => {
  const result = await FaqService.getAllFaq();

  sendResponse(res, {
    statusCode: HTTP_STATUS_CODES.CREATED,
    success: true,
    message: "Faq updated successfully",
    data: result,
  });
});

const deleteById = handleController(async (req, res) => {
  const result = await FaqService.deleteById(req.params.faqId as string);

  sendResponse(res, {
    statusCode: HTTP_STATUS_CODES.CREATED,
    success: true,
    message: "Faq deleted successfully",
    data: result,
  });
});

export const FaqController = { createFaq, updateFaq, getAllFaq, deleteById };
