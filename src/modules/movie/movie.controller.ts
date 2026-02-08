import { HTTP_STATUS_CODES } from "@/shared/constants";
import handleController from "@/shared/utils/controller.utils";
import sendResponse from "@/shared/utils/response.utils";
import { MovieService } from "./movie.service";

const getMovies = handleController(async (req, res) => {
  const movies = await MovieService.getMovies();

  sendResponse(res, {
    statusCode: HTTP_STATUS_CODES.OK,
    data: movies.movies,
    meta: movies.pagination,
  });
});

const getMovieDetailsById = handleController(async (req, res) => {
  const movieId = req.params.movieId as string;
  const movie = await MovieService.getMovieDetailsById(movieId);

  sendResponse(res, {
    statusCode: HTTP_STATUS_CODES.OK,
    data: movie,
  });
});

export const MovieController = { getMovies, getMovieDetailsById };
