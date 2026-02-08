import { config } from "@/config";
import type { PaginationMeta } from "@/core/database/builders/queryBuilder";
import axios from "axios";
import type { getMoviesResponse } from "./moviebox-responce.types";

export class MovieApiProvider {
  baseUrl = config.moviebox.apiUrl;

  async getMovies({ page = 0, perPage = 18 } = {}) {
    const { data } = await axios.get<{ data: getMoviesResponse }>(
      `${this.baseUrl}/wefeed-h5api-bff/subject/trending?page=${page}&perPage=${perPage}`,
    );

    return {
      movies: data.data.subjectList,
      pagination: {
        currentPage: page,
        perPage,
        totalItems: +data.data.pager.totalCount,
        hasNextPage: data.data.pager.hasMore,
        hasPreviousPage: +data.data.pager.page > 0,
        itemsPerPage: data.data.pager.perPage,
        totalPages: data.data.pager.totalCount / data.data.pager.perPage,
      } as PaginationMeta,
    };
  }

  async getPopularMovies({ page = 0, perPage = 18 } = {}) {
    const response = await axios.get(
      `${this.baseUrl}/wefeed-h5api-bff/subject/popular?page=${page}&perPage=${perPage}`,
    );
    return response.data;
  }

  async getAnimations({ page = 0, perPage = 18 }) {
    const response = await axios.post(
      "https://h5-api.aoneroom.com/wefeed-h5api-bff/subject/filter",
      {
        page,
        perPage,
        channelId: 1006,
      },
    );
    return response.data;
  }

  async getMovieDetails(movieId: string) {
    const response = await axios.get(`${this.baseUrl}/subject/${movieId}`);
    return response.data;
  }
}
