export type CurrencyCode = string;
export type CountryCode = string;

export type ListingStatus =
  | "draft"
  | "pending_review"
  | "published"
  | "paused"
  | "rejected"
  | "archived";

export type TransactionMode = "direct" | "facilitated";

export interface ApiError {
  statusCode: number;
  message: string;
  error?: string;
}
