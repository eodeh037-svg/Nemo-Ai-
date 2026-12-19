export type Tx = {
  id: number | string;
  name: string;
  category: string;
  amount: number;
  date: string;
};

export type Goal = { id?: string; name: string; target: number; saved: number; date: string };
export type Profile = {
  name: string;
  email: string;
  income: number;
  expenses: number;
  savings: number;
  employment: string;
  frequency: string;
  commitments: string;
  difficulty: string;
  priority: string;
};

const now = new Date();

export const monthName = (offset = 0) => {
  const today = new Date();
  return new Date(today.getFullYear(), today.getMonth() - offset, 1).toLocaleDateString('en', {
    month: 'long',
    year: 'numeric',
  });
};
export const localDate = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
export const dateAt = (day: number) => {
  const today = new Date();
  return localDate(new Date(today.getFullYear(), today.getMonth(), day));
};

/** First and last day of the month `offset` months before the current one, as YYYY-MM-DD. */
export const monthRange = (offset = 0): { start: string; end: string } => {
  const today = new Date();
  return {
    start: localDate(new Date(today.getFullYear(), today.getMonth() - offset, 1)),
    end: localDate(new Date(today.getFullYear(), today.getMonth() - offset + 1, 0)),
  };
};

/** Transactions whose timestamps fall inside the given calendar month. */
export const txInMonth = <T extends { date: string }>(items: T[], offset = 0): T[] => {
  const { start, end } = monthRange(offset);
  return items.filter((item) => item.date >= start && item.date <= end);
};
export const prettyDate = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString('en', { month: 'short', day: 'numeric' });

export const categories = [
  { name: 'Food & dining', color: '#22634f', limit: 60000 },
  { name: 'Transport', color: '#73bda6', limit: 42000 },
  { name: 'Bills & utilities', color: '#e8bc62', limit: 45000 },
  { name: 'Shopping', color: '#aac4d8', limit: 32000 },
  { name: 'Other', color: '#d5ded3', limit: 21000 },
];

export const seeded: Tx[] = [
  {
    id: 1,
    name: 'Shoprite Ikeja',
    category: 'Food & dining',
    amount: -12400,
    date: dateAt(Math.min(22, now.getDate())),
  },
  {
    id: 2,
    name: 'Bolt Ride',
    category: 'Transport',
    amount: -3500,
    date: dateAt(Math.min(21, now.getDate())),
  },
  { id: 3, name: 'Monthly Salary', category: 'Income', amount: 300000, date: dateAt(1) },
  ...[-39600, -31100, -28900, -23500, -18000].map((amount, i) => ({
    id: i + 4,
    name: ['Groceries & meals', 'Fuel & transit', 'Electricity and internet', 'Online purchases', 'Other expenses'][i],
    category: categories[i].name,
    amount,
    date: dateAt(Math.min(5 + i * 2, now.getDate())),
  })),
];

export const baseProfile: Profile = {
  name: 'Adaeze Okafor',
  email: 'adaeze@example.com',
  income: 300000,
  expenses: 157000,
  savings: 50000,
  employment: 'Employed',
  frequency: 'Monthly',
  commitments: 'Internet, streaming',
  difficulty: 'Keeping track of expenses',
  priority: 'Build savings',
};

export const initialGoals: Goal[] = [
  {
    name: 'Emergency fund',
    saved: 150000,
    target: 250000,
    date: localDate(new Date(now.getFullYear(), now.getMonth() + 4, 1)),
  },
];

export const nav = [
  { label: 'Home', icon: 'home', route: '/' },
  { label: 'Insights', icon: 'chart', route: '/insights' },
  { label: 'Nemo AI', icon: 'spark', route: '/nemo-ai' },
  { label: 'Activity', icon: 'activity', route: '/activity' },
  { label: 'Profile', icon: 'user', route: '/profile' },
];

export const plans = [
  { label: 'Budget', icon: 'wallet', route: '/budget' },
  { label: 'Savings goals', icon: 'target', route: '/savings-goals' },
  { label: 'Find an advisor', icon: 'people', route: '/advisors' },
];

export const advisors = [
  {
    name: 'Chidi Eze',
    initials: 'CE',
    role: 'Budgeting & debt management',
    experience: '8 years of experience',
    bio: 'Chidi helps individuals create practical spending plans, manage debt, and establish healthy money habits.',
  },
  {
    name: 'Amaka Bello',
    initials: 'AB',
    role: 'Savings & long-term planning',
    experience: '11 years of experience',
    bio: 'Amaka focuses on emergency funds, savings milestones, and turning big financial goals into practical next steps.',
  },
  {
    name: 'Tunde Adeyemi',
    initials: 'TA',
    role: 'Personal finance coaching',
    experience: '6 years of experience',
    bio: 'Tunde works with early-career professionals on cash flow, financial confidence, and planning for irregular income.',
  },
];

export const screenIntro: Record<string, string> = {
  Insights: 'Understand your habits and see where your money is going.',
  Activity: 'Search and review your income and expenses.',
  Profile: 'Manage your personal and financial preferences.',
  Budget: 'Give every amount a purpose.',
  'Savings goals': 'Make steady progress toward what matters most.',
  'Find an advisor': 'Explore specialists for your next financial decision.',
  'Nemo AI': 'Your Smart Financial Companion.',
};

export const routeToView: Record<string, string> = {
  '/': 'Home',
  '/insights': 'Insights',
  '/nemo-ai': 'Nemo AI',
  '/activity': 'Activity',
  '/profile': 'Profile',
  '/budget': 'Budget',
  '/savings-goals': 'Savings goals',
  '/advisors': 'Find an advisor',
  '/splash': 'Splash',
  '/welcome': 'Welcome',
  '/sign-in': 'Sign in',
  '/create-account': 'Create account',
  '/onboarding': 'Onboarding',
};

export const viewToRoute: Record<string, string> = Object.fromEntries(
  Object.entries(routeToView).map(([route, view]) => [view, route]),
);

export const mainRoutes = new Set([
  '/',
  '/insights',
  '/nemo-ai',
  '/activity',
  '/profile',
  '/budget',
  '/savings-goals',
  '/advisors',
]);

export const authRoutes = new Set([
  '/splash',
  '/welcome',
  '/sign-in',
  '/create-account',
  '/onboarding',
]);
