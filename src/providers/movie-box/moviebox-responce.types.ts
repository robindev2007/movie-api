import type {
  MovieBoxApiPager,
  MovieBoxMovie,
} from "@/modules/movie/movie.types";

export type getMoviesResponse = {
  subjectList: MovieBoxMovie[];
  pager: MovieBoxApiPager;
};
