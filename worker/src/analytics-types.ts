// Analytics event + stats shapes.
export const EVENT_TYPES = ["visit", "film", "book", "share", "share_app"] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export interface AnalyticsEvent {
  type: EventType;
  /** Film key + title (for "book"/"film"/"share"); cinema id (for "book"/"share"). */
  film?: string;
  title?: string;
  cinema?: string;
  /** Opened from the home-screen app. */
  installed?: boolean;
  lang?: string;
}

export interface Stats {
  from: string;
  to: string;
  days: { day: string; visitors: number; visits: number; films: number; books: number; bookers: number; shares: number }[];
  totals: { visitors: number; visits: number; films: number; books: number; bookers: number; shares: number; installedVisitors: number };
  topFilms: { film: string; title: string; n: number }[];
  topCinemas: { cinema: string; n: number }[];
}

