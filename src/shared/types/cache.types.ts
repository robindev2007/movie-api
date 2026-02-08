export type CacheTag =
  | "user"
  | "faq"
  | "pet"
  | "professional"
  | "service"
  | "notification"
  | (string & {}); // Allows for dynamic tags like "faq:123"
