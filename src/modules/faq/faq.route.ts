import { authorize } from "@/shared/middlewares/auth.middleware";
import {
  cacheResponse,
  invalidateCache,
} from "@/shared/middlewares/cache.middleware";
import { uploadSingle } from "@/shared/middlewares/upload.middleware";
import validateRequest from "@/shared/middlewares/validateRequest.middleware";
import { Router } from "express";
import { FaqController } from "./faq.controller";
import { faqValidation } from "./faq.validation";

const router = Router();

router.post(
  "/",
  authorize("SUPER_ADMIN"),
  invalidateCache(["faq"]),
  validateRequest(faqValidation.create),
  FaqController.createFaq,
);

router.patch(
  "/:faqId",
  authorize("SUPER_ADMIN"),
  invalidateCache(["faq"]),
  validateRequest(faqValidation.update),
  FaqController.updateFaq,
);

router.get("/", cacheResponse(["faq"]), FaqController.getAllFaq);

router.patch(
  "/delete/:faqId",
  uploadSingle("attachment", {
    maxSize: "10mb",
  }),
  authorize("SUPER_ADMIN"),
  FaqController.deleteById,
);
router.get("/", cacheResponse(["faq"]), FaqController.getAllFaq);

export const FaqRoutes = router;
