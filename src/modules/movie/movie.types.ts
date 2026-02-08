export interface MovieBoxMovie {
  subjectId: string;
  subjectType: number;
  title: string;
  description: string;
  releaseDate: string;
  duration: number;
  genre: string;
  cover: MovieBoxMovieCover;
  countryName: string;
  imdbRatingValue: string;
  subtitles: string;
  ops: string;
  hasResource: boolean;
  trailer: any;
  detailPath: string;
  staffList: any[];
  appointmentCnt: number;
  appointmentDate: string;
  corner: string;
  imdbRatingCount: number;
  stills: MovieBoxMovieStills;
  postTitle: string;
  season: number;
  dubs: any[];
}

export interface MovieBoxMovieCover {
  url: string;
  width: number;
  height: number;
  size: number;
  format: string;
  thumbnail: string;
  blurHash: string;
  gif: any;
  avgHueLight: string;
  avgHueDark: string;
  id: string;
}

export interface MovieBoxMovieStills {
  url: string;
  width: number;
  height: number;
  size: number;
  format: string;
  thumbnail: string;
  blurHash: string;
  gif: any;
  avgHueLight: string;
  avgHueDark: string;
  id: string;
}

export type MovieBoxApiPager = {
  hasMore: boolean;
  nextPage: string;
  page: string;
  totalCount: number;
  perPage: number;
};
