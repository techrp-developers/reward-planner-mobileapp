export interface BirthdayEmployee {
  id: string | number;
  name: string;
  designation: string;
  department: string;
  photo?: string | null;
  message?: string | null;
  isSelf?: boolean;
  wished?: boolean;
}

export interface BirthdayWishesReceived {
  count: number;
  // Most recent senders first, at most 3
  senders: string[];
}

export interface BirthdayAPIResponse {
  success: boolean;
  data: BirthdayEmployee[];
}

export interface AnnouncementItem {
  id: string | number;
  /** Short label such as "HR", "Notice", "Policy" or "Event". */
  tag: string;
  title: string;
  body: string;
  date?: string | null;
  /** MaterialCommunityIcons glyph shown beside the tag. */
  icon?: string;
}

/** One slide in the dashboard highlights carousel. */
export type HighlightItem =
  | { kind: 'birthday'; employee: BirthdayEmployee }
  | { kind: 'announcement'; announcement: AnnouncementItem };
