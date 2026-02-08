import { Router } from "express";
import { MovieController } from "./movie.controller";

const router = Router();

router.get("/", MovieController.getMovies);

// get move details by id
router.get("/:movieId", MovieController.getMovieDetailsById);

export const MovieRoutes = router;
