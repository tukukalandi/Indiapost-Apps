export const CATEGORIES = [
  "Finacle",
  "APT 2.0",
  "Savings",
  "PLI/RPLI",
  "Business Developement",
  "Others"
];

export interface AppRecord {
  id: string;
  title: string;
  description: string;
  htmlContent: string;
  category?: string;
  authorUid: string;
  createdAt: number;
}
