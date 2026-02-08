import { AuthRoutes } from "@/modules/auth/auth.route";
import { FaqRoutes } from "@/modules/faq/faq.route";
import { MovieRoutes } from "@/modules/movie/movie.route";
import { NotificationRoutes } from "@/modules/notification/notification.route";
import { UserRoutes } from "@/modules/user/user.route";
import { Router } from "express";

type ModuleRoute = {
  route: Router;
  path: string;
};

const globalRouter = Router();

const moduleRoutes: ModuleRoute[] = [
  {
    path: "/auth",
    route: AuthRoutes,
  },

  {
    path: "/notifications",
    route: NotificationRoutes,
  },

  {
    path: "/users",
    route: UserRoutes,
  },

  {
    path: "/faqs",
    route: FaqRoutes,
  },

  {
    path: "/notifications",
    route: NotificationRoutes,
  },

  // movie
  {
    path: "/movies",
    route: MovieRoutes,
  },
];

moduleRoutes.forEach((route) => globalRouter.use(route.path, route.route));

export default globalRouter;
