export type NotificationSetting = {
  id: string;
  label: string;
  description: string;
  defaultEnabled: boolean;
};

export const notificationSettings: NotificationSetting[] = [
  { id: "email", label: "Email notifications", description: "Get account activity updates in your inbox.", defaultEnabled: true },
  { id: "push", label: "Push notifications", description: "Real-time alerts on your phone and desktop.", defaultEnabled: true },
  { id: "weekly-summary", label: "Weekly summary", description: "A recap of your spending, sent every Monday.", defaultEnabled: true },
  { id: "budget-alerts", label: "Budget alerts", description: "Get notified when a budget category is close to its limit.", defaultEnabled: true },
  { id: "goal-reminders", label: "Goal reminders", description: "Nudges to keep your savings goals on track.", defaultEnabled: false },
  { id: "product-updates", label: "Product updates", description: "News about new ARGUS features.", defaultEnabled: false },
];

export type Session = {
  id: string;
  device: string;
  location: string;
  lastActive: string;
  current: boolean;
};

export const sessions: Session[] = [
  { id: "s1", device: "Chrome on macOS", location: "Austin, TX", lastActive: "Active now", current: true },
  { id: "s2", device: "Safari on iPhone", location: "Austin, TX", lastActive: "2 days ago", current: false },
  { id: "s3", device: "Chrome on Windows", location: "Dallas, TX", lastActive: "3 weeks ago", current: false },
];
