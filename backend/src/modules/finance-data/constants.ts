export const EXPENSE_CATEGORIES = [
  'Food & dining',
  'Transport',
  'Bills & utilities',
  'Shopping',
  'Other',
] as const;

export const TRANSACTION_CATEGORIES = ['Income', ...EXPENSE_CATEGORIES] as const;
