import { MovieApiProvider } from "@/providers/movie-box/movie-api.provider";

const getMovies = async () => {
  const movieApiProvider = new MovieApiProvider();

  const movies = await movieApiProvider.getMovies();

  return movies;
};

const getMovieDetailsById = async (movieId: string) => {
  const movieApiProvider = new MovieApiProvider();

  const movieDetails = await movieApiProvider.getMovieDetails(movieId);

  return movieDetails;
};

export const MovieService = {
  getMovies,
  getMovieDetailsById,
};
