export type StatCard = {
  label: string;
  value: string;
  cents: string;
  change?: string;
  positive?: boolean;
  caption?: string; // defaults to "vs last month"
};
