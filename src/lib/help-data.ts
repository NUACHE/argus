import {
  ArrowLeftRight,
  BarChart2,
  Mail,
  MessageCircle,
  Rocket,
  ShieldCheck,
  Target,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export type HelpTopic = {
  title: string;
  description: string;
  articleCount: number;
  icon: LucideIcon;
};

export const helpTopics: HelpTopic[] = [
  { title: "Getting started", description: "Set up your account and connect accounts", articleCount: 8, icon: Rocket },
  { title: "Transactions", description: "Track, filter, and export your activity", articleCount: 6, icon: ArrowLeftRight },
  { title: "Budgets & goals", description: "Create budgets and savings goals", articleCount: 10, icon: Target },
  { title: "Assets", description: "Manage everything you own in one place", articleCount: 5, icon: Wallet },
  { title: "Analytics", description: "Understand your spending trends", articleCount: 4, icon: BarChart2 },
  { title: "Security & privacy", description: "Keep your account and data safe", articleCount: 7, icon: ShieldCheck },
];

export type FaqItem = {
  question: string;
  answer: string;
};

export const faqs: FaqItem[] = [
  {
    question: "How do I connect a bank account?",
    answer:
      "Go to Wallet in the sidebar, select Assets, then Add new asset. Choose your bank from the list and follow the secure sign-in prompts to link your account.",
  },
  {
    question: "Is my financial data secure?",
    answer:
      "Yes. ARGUS uses bank-level 256-bit encryption in transit and at rest, and we never store your bank credentials. You can also enable two-factor authentication under Settings > Security.",
  },
  {
    question: "How do I start a new month?",
    answer:
      "Open the dashboard near the end of the month and choose Start. ARGUS keeps last month's transactions and your budget limits. Spend for the new month starts at zero. You can still flip back to last month with the month control.",
  },
  {
    question: "Can I export my transactions?",
    answer:
      "Yes. On the Transactions page, use the Export CSV button in the toolbar to download your filtered transaction history.",
  },
  {
    question: "How do savings goals work?",
    answer:
      "Goals can track money, a count (like books or kilometers), or milestones (like course modules). Create one from the Goals page and log progress as you go.",
  },
  {
    question: "How do I change my currency or date format?",
    answer:
      "Go to Settings > Preferences to update your currency, date format, and language.",
  },
  {
    question: "How do I delete my account?",
    answer:
      "You can permanently delete your account from Settings under the Danger zone section. This action cannot be undone.",
  },
];

export type ContactChannel = {
  title: string;
  description: string;
  actionLabel: string;
  icon: LucideIcon;
};

export const contactChannels: ContactChannel[] = [
  { title: "Email support", description: "We usually reply within a few hours.", actionLabel: "support@finset.app", icon: Mail },
  { title: "Live chat", description: "Chat with our team, Mon-Fri 9am-6pm CT.", actionLabel: "Start a chat", icon: MessageCircle },
];
