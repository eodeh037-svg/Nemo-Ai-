import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { usePathname, useRouter } from 'expo-router';
import { Platform } from 'react-native';

import {
  api,
  apiErrorMessage,
  ApiRequestError,
  PAY_FREQUENCIES,
  type AuthUser,
  type ChatConversation,
  type ChatMessageRecord,
  type FinancialProfile,
  type FinancialProfileCompleteInput,
  type LoginInput,
  type PayFrequency,
  type RegisterInput,
} from '@/lib/api';

import {
  chatReducer,
  friendlyChatError,
  initialChatState,
  messagesFromApi,
  type LocalChatMessage,
} from '@/lib/chat-state';

import { authenticatedRequest, SessionExpiredError } from '@/lib/auth-session';
import { formatMoney, getCurrencySymbol, parseMoney } from '@/lib/currency';
import { clearTokens, readTokens, saveTokens } from '@/lib/secure-token-storage';

import { requireOptionalNativeModule } from 'expo';

import {
  baseProfile,
  categories,
  dateAt,
  localDate,
  routeToView,
  txInMonth,
  type Goal,
  type Profile,
  type Tx,
} from '@/constants/data';

type SpeechResultEvent = { isFinal: boolean; results: { transcript: string }[] };
type SpeechErrorEvent = { error: string };

type SpeechEventMap = {
  result: SpeechResultEvent;
  end: undefined;
  error: SpeechErrorEvent;
};

type SpeechRecognitionModule = {
  start: (options: { lang: string; interimResults: boolean; continuous: boolean }) => void;
  stop: () => void;
  abort: () => void;
  isRecognitionAvailable: () => boolean;
  requestPermissionsAsync: () => Promise<{ granted: boolean }>;
  addListener: <K extends keyof SpeechEventMap>(
    eventName: K,
    listener: (event: SpeechEventMap[K]) => void,
  ) => { remove: () => void };
};

// The native module only exists in builds that include expo-speech-recognition.
// Expo Go and older APKs do not, and requiring the package throws during module
// evaluation there - so the native module is probed without throwing and voice
// input degrades to a friendly message instead of crashing the app.
const loadSpeechRecognition = (): SpeechRecognitionModule | null => {
  if (Platform.OS === 'web') {
    try {
      // Registers the web implementation exposed through the same module name.
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      require('expo-speech-recognition');
    } catch {
      return null;
    }
  }
  return requireOptionalNativeModule<SpeechRecognitionModule>('ExpoSpeechRecognition');
};

type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

export type Commitment = { id: number; name: string; amount: number; dueDay: number };

const currentMonthKey = (): string => {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
};

export type FinancialDraft = {
  currency: string;
  monthlyIncome: string;
  payFrequency: PayFrequency;
  monthlyFixedExpenses: string;
  monthlyVariableExpenses: string;
  monthlySavingsTarget: string;
  financialGoals: string[];
  financialChallenges: string[];
  name: string;
  email: string;
};

const emptyFinancialDraft = (): FinancialDraft => ({
  currency: 'NGN',
  monthlyIncome: '',
  payFrequency: 'monthly',
  monthlyFixedExpenses: '',
  monthlyVariableExpenses: '',
  monthlySavingsTarget: '',
  financialGoals: [],
  financialChallenges: [],
  name: '',
  email: '',
});

const draftFromProfile = (profile: FinancialProfile): FinancialDraft => ({
  currency: profile.currency || 'NGN',
  monthlyIncome: String(profile.monthlyIncome ?? ''),
  payFrequency: (PAY_FREQUENCIES as readonly string[]).includes(profile.payFrequency)
    ? profile.payFrequency
    : 'monthly',
  monthlyFixedExpenses: String(profile.monthlyFixedExpenses ?? ''),
  monthlyVariableExpenses: String(profile.monthlyVariableExpenses ?? ''),
  monthlySavingsTarget: String(profile.monthlySavingsTarget ?? ''),
  financialGoals: profile.financialGoals ?? [],
  financialChallenges: profile.financialChallenges ?? [],
  name: '',
  email: '',
});

const amountOf = (value: string) => parseMoney(value) ?? 0;

const toLocalMessages = (records: ChatMessageRecord[]): LocalChatMessage[] =>
  messagesFromApi(records);

const toFinancialInput = (draft: FinancialDraft): FinancialProfileCompleteInput => ({
  currency: draft.currency,
  monthlyIncome: amountOf(draft.monthlyIncome),
  payFrequency: draft.payFrequency,
  monthlyFixedExpenses: amountOf(draft.monthlyFixedExpenses),
  monthlyVariableExpenses: amountOf(draft.monthlyVariableExpenses),
  monthlySavingsTarget: amountOf(draft.monthlySavingsTarget),
  financialGoals: draft.financialGoals,
  financialChallenges: draft.financialChallenges,
});

function useNemoStore() {
  const router = useRouter();
  const pathname = usePathname();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [tx, setTx] = useState<Tx[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [limits, setLimits] = useState<number[]>([]);
  const [hidden, setHidden] = useState(false);
  const [period, setPeriod] = useState(0);
  const [slice, setSlice] = useState(-1);
  const [modal, setModal] = useState('');
  const [toast, setToast] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [detail, setDetail] = useState<Tx>();
  const [goalIndex, setGoalIndex] = useState(0);
  const [advisor, setAdvisor] = useState(0);
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<Profile>(baseProfile);
  const [settings, setSettings] = useState({ reminders: true, insights: true, privacy: false });
  const [chatState, dispatchChat] = useReducer(chatReducer, initialChatState);
  const [prompt, setPrompt] = useState('');
  const [unread, setUnread] = useState(true);
  const [voice, setVoice] = useState(false);
  const [commitments, setCommitments] = useState<Commitment[]>([]);
  // Paid entries are stored with their calendar month so a new month starts fresh.
  const [paid, setPaid] = useState<{ month: string; names: string[] }>({ month: '', names: [] });
  const [week, setWeek] = useState(-1);
  const [authStatus, setAuthStatus] = useState<AuthStatus>('loading');
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authPreview, setAuthPreview] = useState(false);
  const [financialProfile, setFinancialProfile] = useState<FinancialProfile | null>(null);
  const [financialDraft, setFinancialDraft] = useState<FinancialDraft>(emptyFinancialDraft);
  const [financialBusy, setFinancialBusy] = useState(false);
  const [financialError, setFinancialError] = useState('');
  const authBusyRef = useRef(false);
  const restoreStartedRef = useRef(false);
  const lastAutosaveRef = useRef('');
  const chatInFlightRef = useRef(false);
  const financeLoadedForRef = useRef<string | null>(null);

  const { messages, thinking } = chatState;

  const isAuthenticated = authStatus === 'authenticated' && authUser !== null;
  const isAuthPreview = authPreview;

  const view = routeToView[pathname] ?? 'Home';
  const isCurrent = period === 0;

  // Transactions are the single source of truth for monthly figures: every
  // monthly value is derived from this calendar-month slice, so a new month
  // starts a fresh period automatically (no stored counters to reset, no
  // duplicates, identical on every device).
  const monthTx = useMemo(() => txInMonth(tx, period), [tx, period]);
  const monthSortedTx = useMemo(
    () => [...monthTx].sort((a, b) => b.date.localeCompare(a.date)),
    [monthTx],
  );

  const categoryTotals = useMemo(
    () =>
      categories.map((category) =>
        monthTx
          .filter((item) => item.category === category.name && item.amount < 0)
          .reduce((sum, item) => sum - item.amount, 0),
      ),
    [monthTx],
  );
  const spent = categoryTotals.reduce((sum, value) => sum + value, 0);
  const income = isCurrent && financialProfile?.monthlyIncome
    ? financialProfile.monthlyIncome + monthTx.filter((item) => item.amount > 0).reduce((sum, item) => sum + item.amount, 0)
    : financialProfile?.monthlyIncome ?? profile?.income ?? 0;
  const savings = isCurrent && financialProfile?.monthlySavingsTarget !== undefined
    ? financialProfile.monthlySavingsTarget
    : profile?.savings ?? 0;
  const available = income - spent - savings;
  const limit = limits.reduce((sum, value) => sum + value, 0);
  // With no budget configured there is no meaningful usage percentage.
  const percent = limit > 0 ? Math.round((spent / limit) * 100) : 0;

  const currencyCode =
    pathname === '/onboarding' ? financialDraft.currency || 'NGN' : financialProfile?.currency || 'NGN';
  const currencySymbol = getCurrencySymbol(currencyCode);
  const money = useCallback((n: number) => formatMoney(n, currencyCode), [currencyCode]);
  const visible = useCallback((n: number) => (hidden ? '••••••' : money(n)), [hidden, money]);

  const financialSummary = useMemo(
    () => {
      if (financialProfile) {
        return {
          currency: financialProfile.currency,
          monthlyIncome: financialProfile.monthlyIncome,
          monthlyFixedExpenses: financialProfile.monthlyFixedExpenses,
          monthlyVariableExpenses: financialProfile.monthlyVariableExpenses,
          monthlyExpenses:
            (financialProfile.monthlyFixedExpenses ?? 0) + (financialProfile.monthlyVariableExpenses ?? 0),
          monthlySavingsTarget: financialProfile.monthlySavingsTarget,
          payFrequency: financialProfile.payFrequency,
          goals: financialProfile.financialGoals ?? [],
          challenges: financialProfile.financialChallenges ?? [],
          onboardingCompleted: financialProfile.onboardingCompleted,
        };
      }
      return {
        currency: currencyCode,
        monthlyIncome: undefined,
        monthlyFixedExpenses: undefined,
        monthlyVariableExpenses: undefined,
        monthlyExpenses: undefined,
        monthlySavingsTarget: undefined,
        payFrequency: undefined,
        goals: [],
        challenges: [],
        onboardingCompleted: false,
      };
    },
    [currencyCode, financialProfile],
  );

  const sortedTx = useMemo(() => [...tx].sort((a, b) => b.date.localeCompare(a.date)), [tx]);
  const displayTx = useMemo(
    () =>
      sortedTx.filter(
        (item) =>
          (filter === 'All' ||
            (filter === 'Income' ? item.amount > 0 : filter === 'Expenses' ? item.amount < 0 : item.category === filter)) &&
          `${item.name} ${item.category}`.toLowerCase().includes(search.toLowerCase()),
      ),
    [sortedTx, filter, search],
  );

  const firstGoal = goals[0];

  // The month key is recomputed on every render, so when the calendar month
  // changes the paid list naturally resets to empty.
  const monthKey = currentMonthKey();
  const paidNames = useMemo(
    () => (paid.month === monthKey ? paid.names : []),
    [paid, monthKey],
  );

  const commitmentsView = useMemo(() => {
    const today = new Date();
    const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
    return commitments
      .map((item) => ({
        ...item,
        date: localDate(
          new Date(today.getFullYear(), today.getMonth(), Math.min(item.dueDay, lastDay)),
        ),
        isPaid: paidNames.includes(item.name),
      }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [commitments, paidNames]);

  const upcoming = useMemo(
    () => commitmentsView.filter((item) => !item.isPaid),
    [commitmentsView],
  );

  const addCommitment = useCallback((input: { name: string; amount: number; dueDay: number }) => {
    setCommitments((current) => [{ id: Date.now(), ...input }, ...current]);
  }, []);

  const removeCommitment = useCallback((id: number) => {
    setCommitments((current) => current.filter((item) => item.id !== id));
  }, []);

  const togglePaid = useCallback((name: string) => {
    const key = currentMonthKey();
    setPaid((current) => {
      const names = current.month === key ? current.names : [];
      return {
        month: key,
        names: names.includes(name) ? names.filter((item) => item !== name) : [...names, name],
      };
    });
  }, []);

  const announce = useCallback((message: string) => setToast(message), []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 3600);
    return () => clearTimeout(timer);
  }, [toast]);

  const applyProfile = useCallback((next: Profile, adjustExpenses = false) => {
    setProfile(next);
    setTx((old) => {
      const updated = old.map((item) => (item.id === 3 ? { ...item, amount: next.income } : item));
      if (!adjustExpenses) return updated;
      const total = old.filter((item) => item.amount < 0).reduce((sum, item) => sum - item.amount, 0);
      return updated
        .flatMap((item) =>
          item.amount < 0
            ? next.expenses > 0
              ? [{ ...item, amount: -(total ? Math.round((-item.amount / total) * next.expenses) : 0) }]
              : []
            : [item],
        )
        .filter((item) => item.amount !== 0)
        .concat(
          !total && next.expenses > 0
            ? [{ id: Date.now(), name: 'Estimated monthly expenses', category: 'Other', amount: -next.expenses, date: dateAt(1) }]
            : [],
        );
    });
  }, []);

  const loadConversations = useCallback(
    async (silent = false): Promise<ChatConversation[]> => {
      dispatchChat({ type: 'conversations-started' });
      try {
        const page = await authenticatedRequest((token) =>
          api.chat.conversations(token, { limit: 20 }),
        );
        dispatchChat({ type: 'conversations-loaded', items: page.items });
        return page.items;
      } catch (error) {
        const message = friendlyChatError(error);
        dispatchChat({ type: 'load-failed', error: message });
        if (!silent) announce(message);
        return [];
      }
    },
    [announce],
  );

  const openConversation = useCallback(
    async (id: string, silent = false) => {
      if (chatInFlightRef.current) return;
      dispatchChat({ type: 'history-started' });
      try {
        const detail = await authenticatedRequest((token) =>
          api.chat.conversation(token, id, { limit: 100 }),
        );
        dispatchChat({
          type: 'history-loaded',
          conversationId: detail.conversation.id,
          messages: toLocalMessages(detail.messages),
        });
      } catch (error) {
        const message = friendlyChatError(error);
        dispatchChat({ type: 'load-failed', error: message });
        if (!silent) announce(message);
      }
    },
    [announce],
  );

  const send = useCallback(
    async (text: string) => {
      const clean = text.trim();
      if (!clean || chatInFlightRef.current || thinking) return;

      chatInFlightRef.current = true;
      dispatchChat({ type: 'send-started', text: clean });
      setPrompt('');

      try {
        const result = await authenticatedRequest((token) =>
          api.chat.send(token, {
            ...(chatState.conversationId ? { conversationId: chatState.conversationId } : {}),
            message: clean,
          }),
        );
        dispatchChat({
          type: 'send-succeeded',
          conversationId: result.conversation.id,
          reply: result.message.content,
        });
        void loadConversations(true);
      } catch (error) {
        const message = friendlyChatError(error);
        dispatchChat({ type: 'send-failed', error: message });
        announce(message);
      } finally {
        chatInFlightRef.current = false;
      }
    },
    [announce, chatState.conversationId, loadConversations, thinking],
  );

  const retryLastMessage = useCallback(() => {
    if (chatState.lastFailedText) void send(chatState.lastFailedText);
  }, [chatState.lastFailedText, send]);

  const startNewConversation = useCallback(() => {
    dispatchChat({ type: 'new-conversation' });
    setPrompt('');
  }, []);

  const deleteChatConversation = useCallback(
    async (id: string) => {
      if (chatInFlightRef.current) return;
      dispatchChat({ type: 'history-started' });
      try {
        await authenticatedRequest((token) => api.chat.deleteConversation(token, id));
        if (chatState.conversationId === id) dispatchChat({ type: 'new-conversation' });
        else dispatchChat({ type: 'hydrated' });
        void loadConversations(true);
        announce('Conversation deleted.');
      } catch (error) {
        const message = friendlyChatError(error);
        dispatchChat({ type: 'load-failed', error: message });
        announce(message);
      }
    },
    [announce, chatState.conversationId, loadConversations],
  );

  const clearChatError = useCallback(() => dispatchChat({ type: 'clear-error' }), []);

  useEffect(() => {
    if (!isAuthenticated || isAuthPreview || chatState.hydrated || thinking) return;
    let cancelled = false;

    (async () => {
      const items = await loadConversations(true);
      if (cancelled) return;
      const latest = items[0];
      if (latest) await openConversation(latest.id, true);
      else dispatchChat({ type: 'hydrated' });
    })();

    return () => {
      cancelled = true;
    };
  }, [
    chatState.hydrated,
    isAuthenticated,
    isAuthPreview,
    loadConversations,
    openConversation,
    thinking,
  ]);

  const voiceCallbackRef = useRef<((text: string) => void) | null>(null);

  useEffect(() => {
    const speech = loadSpeechRecognition();
    if (!speech) return;

    const subscriptions = [
      speech.addListener('result', (event) => {
        if (!event.isFinal) return;
        const transcript = event.results[0]?.transcript;
        if (transcript) voiceCallbackRef.current?.(transcript);
      }),
      speech.addListener('end', () => setVoice(false)),
      speech.addListener('error', (event) => {
        setVoice(false);
        if (event.error === 'not-allowed') {
          announce('Microphone permission is needed for voice input.');
        } else if (event.error !== 'no-speech' && event.error !== 'aborted') {
          announce('Voice input stopped. You can type instead.');
        }
      }),
    ];

    return () => subscriptions.forEach((subscription) => subscription.remove());
  }, [announce]);

  const startVoice = useCallback(
    async (onResult: (text: string) => void) => {
      const speech = loadSpeechRecognition();
      if (!speech) {
        announce('Voice input is not available in this build. You can type instead.');
        return;
      }

      if (voice) {
        speech.stop();
        return;
      }
      const permission = await speech.requestPermissionsAsync();
      if (!permission.granted) {
        announce('Microphone permission is needed for voice input.');
        return;
      }
      if (!speech.isRecognitionAvailable()) {
        announce('Speech recognition is not available on this device. You can type instead.');
        return;
      }
      voiceCallbackRef.current = onResult;
      setVoice(true);
      speech.start({
        lang: 'en-US',
        interimResults: true,
        continuous: false,
      });
    },
    [announce, voice],
  );

  const profileDraft = useCallback(
    () => {
      const expenses =
        profile?.expenses !== undefined
          ? profile.expenses
          : tx.filter((item) => item.amount < 0).reduce((sum, item) => sum - item.amount, 0);
      return {
        currency: 'NGN',
        monthlyIncome: String(profile?.income ?? ''),
        payFrequency: (PAY_FREQUENCIES as readonly string[]).includes(profile?.frequency ?? 'monthly')
          ? (profile?.frequency ?? 'monthly')
          : 'monthly',
        monthlyFixedExpenses: String(expenses ?? ''),
        monthlyVariableExpenses: String(
          (profile?.expenses ?? 0) - (profile?.income ?? 0) + (expenses ?? 0),
        ),
        monthlySavingsTarget: String(profile?.savings ?? ''),
        financialGoals: [],
        financialChallenges: [],
        name: profile?.name ?? '',
        email: profile?.email ?? '',
      };
    },
    [profile, tx],
  );

  const openModal = useCallback((name: string) => setModal(name), []);
  const closeModal = useCallback(() => setModal(''), []);
  const clearAuthError = useCallback(() => setAuthError(''), []);
  const resetFinancialDraft = useCallback(() => {
    setFinancialDraft(emptyFinancialDraft());
    setFinancialError('');
    setFinancialBusy(false);
  }, []);

  const runAuthAction = useCallback(async <T,>(action: () => Promise<T>): Promise<T> => {
    if (authBusyRef.current) throw new Error('Please wait.');
    authBusyRef.current = true;
    setAuthBusy(true);
    setAuthError('');

    // Last-resort watchdog: guarantees the loading state resets even if an
    // inner await (secure storage, an unresponsive network) never settles.
    let watchdog: ReturnType<typeof setTimeout> | undefined;
    const guard = new Promise<never>((_, reject) => {
      watchdog = setTimeout(
        () => reject(new Error('The request took too long. Check your connection and try again.')),
        45_000,
      );
    });

    try {
      return await Promise.race([action(), guard]);
    } finally {
      if (watchdog) clearTimeout(watchdog);
      authBusyRef.current = false;
      setAuthBusy(false);
    }
  }, []);

  const syncProfileIdentity = useCallback((user: AuthUser): void => {
    setProfile(current =>
      current
        ? { ...current, name: user.name, email: user.email }
        : current
    );

    setDraft(current => ({
      ...current,
      name: user.name,
      email: user.email,
    }));
  }, []);

  const applySessionProfile = useCallback((user: AuthUser, saved: FinancialProfile | null) => {
    setProfile(current => ({
      ...(current ?? {
        name: user.name,
        email: user.email,
        income: 0,
        expenses: 0,
        savings: 0,
        employment: '',
        frequency: 'monthly',
        commitments: '',
        difficulty: '',
        priority: '',
      }),
      name: user.name,
      email: user.email,
      income: saved?.monthlyIncome ?? current?.income ?? 0,
      expenses: saved
        ? (saved.monthlyFixedExpenses ?? 0) + (saved.monthlyVariableExpenses ?? 0)
        : current?.expenses ?? 0,
      savings: saved?.monthlySavingsTarget ?? current?.savings ?? 0,
      frequency: saved?.payFrequency ?? current?.frequency ?? 'monthly',
    }));

    setDraft(current => ({
      ...current,
      name: user.name,
      email: user.email,
      income: saved?.monthlyIncome ?? current.income,
      expenses: saved
        ? (saved.monthlyFixedExpenses ?? 0) + (saved.monthlyVariableExpenses ?? 0)
        : current.expenses,
      savings: saved?.monthlySavingsTarget ?? current.savings,
      frequency: saved?.payFrequency ?? current.frequency,
    }));
  }, []);

  const loadFinancialProfile = useCallback(async (): Promise<FinancialProfile | null> => {
    const saved = await authenticatedRequest((token) => api.financialProfile.get(token));
    setFinancialProfile(saved);
    if (saved) setFinancialDraft(draftFromProfile(saved));
    return saved;
  }, []);

  // All monthly figures are derived from these transactions, so they are the
  // user's real records from the backend - never seeded or invented locally.
  const loadFinanceData = useCallback(async () => {
    const [txPage, goalData, budgetData] = await Promise.all([
      authenticatedRequest((token) => api.financeData.listTransactions(token, 1, 500)),
      authenticatedRequest((token) => api.financeData.listGoals(token)),
      authenticatedRequest((token) => api.financeData.listBudgets(token)),
    ]);
    setTx(
      txPage.items.map((item: any) => ({
        id: String(item.id),
        name: String(item.name),
        category: String(item.category),
        amount: Number(item.amount),
        date: String(item.date).slice(0, 10),
      })),
    );
    setGoals(
      goalData.goals.map((item: any) => ({
        id: String(item.id),
        name: String(item.name),
        target: Number(item.target),
        saved: Number(item.saved),
        date: String(item.targetDate).slice(0, 10),
      })),
    );
    setLimits(categories.map((category) => Number(budgetData.budgets[category.name] ?? 0)));
  }, []);

  useEffect(() => {
    if (!isAuthenticated || isAuthPreview || !authUser) return;
    if (financeLoadedForRef.current === authUser.id) return;
    financeLoadedForRef.current = authUser.id;
    void loadFinanceData().catch(() => {
      // A read failure must not lock the app: empty states stay usable and the
      // data is retried on the next launch.
      financeLoadedForRef.current = null;
    });
  }, [authUser, isAuthenticated, isAuthPreview, loadFinanceData]);

  const addTransactionRecord = useCallback(
    async (input: { name: string; category: string; amount: number; date: string }): Promise<boolean> => {
      if (!isAuthenticated || isAuthPreview) {
        setTx((current) => [...current, { id: Date.now(), ...input }]);
        return true;
      }
      try {
        const created = await authenticatedRequest((token) => api.financeData.createTransaction(token, input));
        setTx((current) => [
          ...current,
          {
            id: String(created.id),
            name: String(created.name),
            category: String(created.category),
            amount: Number(created.amount),
            date: String(created.date).slice(0, 10),
          },
        ]);
        return true;
      } catch (error) {
        announce(apiErrorMessage(error));
        return false;
      }
    },
    [announce, isAuthenticated, isAuthPreview],
  );

  const addGoalRecord = useCallback(
    async (input: { name: string; target: number; saved: number; date: string }): Promise<boolean> => {
      if (!isAuthenticated || isAuthPreview) {
        setGoals((current) => [...current, input]);
        return true;
      }
      try {
        const created = await authenticatedRequest((token) =>
          api.financeData.createGoal(token, {
            name: input.name,
            target: input.target,
            saved: input.saved,
            targetDate: input.date,
          }),
        );
        setGoals((current) => [
          ...current,
          {
            id: String(created.id),
            name: String(created.name),
            target: Number(created.target),
            saved: Number(created.saved),
            date: String(created.targetDate).slice(0, 10),
          },
        ]);
        return true;
      } catch (error) {
        announce(apiErrorMessage(error));
        return false;
      }
    },
    [announce, isAuthenticated, isAuthPreview],
  );

  const recordGoalSavings = useCallback(
    async (index: number, amount: number): Promise<boolean> => {
      const goal = goals[index];
      if (!goal) return false;
      if (!isAuthenticated || isAuthPreview || !goal.id) {
        setGoals((current) =>
          current.map((item, i) => (i === index ? { ...item, saved: item.saved + amount } : item)),
        );
        return true;
      }
      try {
        const updated = await authenticatedRequest((token) =>
          api.financeData.addGoalSavings(token, goal.id as string, amount),
        );
        setGoals((current) =>
          current.map((item, i) => (i === index ? { ...item, saved: Number(updated.saved) } : item)),
        );
        return true;
      } catch (error) {
        announce(apiErrorMessage(error));
        return false;
      }
    },
    [announce, goals, isAuthenticated, isAuthPreview],
  );

  const removeGoalRecord = useCallback(
    async (index: number): Promise<boolean> => {
      const goal = goals[index];
      if (!goal) return false;
      if (!isAuthenticated || isAuthPreview || !goal.id) {
        setGoals((current) => current.filter((_, i) => i !== index));
        return true;
      }
      try {
        await authenticatedRequest((token) => api.financeData.deleteGoal(token, goal.id as string));
        setGoals((current) => current.filter((_, i) => i !== index));
        return true;
      } catch (error) {
        announce(apiErrorMessage(error));
        return false;
      }
    },
    [announce, goals, isAuthenticated, isAuthPreview],
  );

  const saveBudgetLimits = useCallback(
    async (next: number[]): Promise<boolean> => {
      if (!isAuthenticated || isAuthPreview) {
        setLimits(next);
        return true;
      }
      try {
        const payload = categories
          .map((category, i) => ({ category: category.name, limit: next[i] }))
          .filter((item) => item.limit > 0);
        const result = await authenticatedRequest((token) => api.financeData.replaceBudgets(token, payload));
        setLimits(
          categories.map((category) => {
            const saved = result.limits.find((item) => item.category === category.name);
            return Number(saved?.limit ?? 0);
          }),
        );
        return true;
      } catch (error) {
        announce(apiErrorMessage(error));
        return false;
      }
    },
    [announce, isAuthenticated, isAuthPreview],
  );

  const signIn = useCallback(
    async (input: LoginInput): Promise<void> => {
      await runAuthAction(async () => {
        const session = await api.login(input);
        await saveTokens(session);
        setAuthPreview(false);
        // Both pieces are required: isAuthenticated checks authUser as well as
        // authStatus. Setting only the status leaves the app looking logged out
        // after a successful sign-in.
        setAuthUser(session.user);
        // A slow or failing profile fetch must never fail a valid sign-in:
        // credentials succeeded, the session is already stored.
        const saved = await loadFinancialProfile().catch(() => null);
        applySessionProfile(session.user, saved);
        // Publish the authenticated state only once the profile is loaded, so
        // the router never briefly sends a returning user to onboarding.
        setAuthStatus('authenticated');
      });
    },
    [applySessionProfile, loadFinancialProfile, runAuthAction],
  );

  const register = useCallback(
    async (input: RegisterInput): Promise<void> => {
      await runAuthAction(async () => {
        const session = await api.register(input);
        await saveTokens(session);
        setAuthPreview(false);
        setAuthUser(session.user);
        setFinancialProfile(null);
        resetFinancialDraft();
        setStep(0);
        applySessionProfile(session.user, null);
        setAuthStatus('authenticated');
      });
    },
    [applySessionProfile, resetFinancialDraft, runAuthAction],
  );

  const signOut = useCallback(async (): Promise<void> => {
    if (authBusyRef.current) return;
    authBusyRef.current = true;
    setAuthBusy(true);
    try {
      const stored = await readTokens();
      if (stored?.refreshToken) await api.logout(stored.refreshToken).catch(() => undefined);
      await clearTokens();
      setAuthUser(null);
      setAuthStatus('unauthenticated');
      setAuthPreview(false);
      setFinancialProfile(null);
      setProfile(null);
      setDraft(baseProfile);
      setTx([]);
      setGoals([]);
      setLimits([]);
      setCommitments([]);
      setPaid({ month: '', names: [] });
      financeLoadedForRef.current = null;
      setStep(0);
      setModal('');
      resetFinancialDraft();
      dispatchChat({ type: 'reset' });
    } finally {
      authBusyRef.current = false;
      setAuthBusy(false);
    }
  }, [resetFinancialDraft]);

  const startAuthPreview = useCallback(
    (route: string) => {
      setModal('');
      setAuthPreview(true);
      setAuthError('');
      // Preview is only a data flag; navigation itself is always Expo Router.
      router.push(route as any);
    },
    [router],
  );

  const saveFinancialProgress = useCallback(
    async (target: number): Promise<boolean> => {
      if (financialBusy) return false;
      if (!isAuthenticated || isAuthPreview) return true;
      setFinancialBusy(true);
      setFinancialError('');
      try {
        const saved = await authenticatedRequest((token) =>
          api.financialProfile.save(token, {
            ...toFinancialInput(financialDraft),
            onboardingStep: Math.min(7, Math.max(0, target)),
          }),
        );
        setFinancialProfile(saved);
        return true;
      } catch (error) {
        const message = apiErrorMessage(error);
        setFinancialError(message);
        announce(message);
        return false;
      } finally {
        setFinancialBusy(false);
      }
    },
    [announce, financialBusy, financialDraft, isAuthPreview, isAuthenticated],
  );

  const saveFinancialProfile = useCallback(async (): Promise<boolean> => {
    if (financialBusy) return false;
    if (!isAuthenticated || isAuthPreview) {
      // Preview mode keeps local-only state; nothing to persist.
      if (authUser) applySessionProfile(authUser, financialProfile);
      return true;
    }
    setFinancialBusy(true);
    setFinancialError('');
    try {
      const saved = await authenticatedRequest((token) =>
        api.financialProfile.save(token, {
          ...toFinancialInput(financialDraft),
          onboardingStep: financialProfile?.onboardingCompleted ? 7 : (financialProfile?.onboardingStep ?? 0),
        }),
      );
      setFinancialProfile(saved);
      setFinancialDraft(draftFromProfile(saved));
      if (authUser) applySessionProfile(authUser, saved);
      announce('Financial profile saved.');
      return true;
    } catch (error) {
      const message = apiErrorMessage(error);
      setFinancialError(message);
      announce(message);
      return false;
    } finally {
      setFinancialBusy(false);
    }
  }, [announce, applySessionProfile, authUser, financialBusy, financialDraft, financialProfile, isAuthPreview, isAuthenticated]);

  const finishOnboarding = useCallback(async (): Promise<void> => {
    if (financialBusy) return;
    if (!isAuthenticated || isAuthPreview) {
      setAuthPreview(false);
      router.push('/');
      return;
    }
    setFinancialBusy(true);
    setFinancialError('');
    try {
      const saved = await authenticatedRequest((token) =>
        api.financialProfile.complete(token, { ...toFinancialInput(financialDraft), onboardingStep: 7 }),
      );
      setFinancialProfile(saved);
      setFinancialDraft(draftFromProfile(saved));
      if (authUser) applySessionProfile(authUser, saved);
      announce('Your financial profile is ready.');
    } catch (error) {
      const message = apiErrorMessage(error);
      setFinancialError(message);
      announce(message);
    } finally {
      setFinancialBusy(false);
    }
  }, [announce, applySessionProfile, authUser, financialBusy, financialDraft, isAuthPreview, isAuthenticated, router]);

  const skipOnboarding = useCallback(() => {
    setAuthPreview(false);
    router.push('/');
  }, [router]);

  useEffect(() => {
    if (restoreStartedRef.current) return;
    restoreStartedRef.current = true;

    (async () => {
      const stored = await readTokens();
      if (!stored) {
        setAuthStatus('unauthenticated');
        return;
      }

      // A manual sign-in can replace stored tokens while restoration is still
      // in flight. Guard every step so a stale request never clears or
      // overwrites the newer session.
      const originalRefreshToken = stored.refreshToken;
      const stillCurrent = async () => {
        const current = await readTokens();
        return current?.refreshToken === originalRefreshToken;
      };

      try {
        const user = await authenticatedRequest((token) => api.me(token));
        if (!(await stillCurrent())) return;
        setAuthUser(user);
        // Supplementary data must never invalidate otherwise valid credentials.
        const saved = await loadFinancialProfile().catch(() => null);
        if (!(await stillCurrent())) return;
        applySessionProfile(user, saved);
        setAuthStatus('authenticated');
      } catch (error) {
        const expired =
          error instanceof SessionExpiredError ||
          (error instanceof ApiRequestError && error.status === 401);
        if (expired && (await stillCurrent())) await clearTokens();
        // Offline/server failures keep the stored tokens so the next launch
        // can retry restoration instead of permanently logging the user out.
        setAuthStatus('unauthenticated');
      }
    })();
  }, [applySessionProfile, loadFinancialProfile]);

  return {
    profile,
    setProfile,
    draft,
    setDraft,
    settings,
    setSettings,
    tx,
    setTx,
    goals,
    setGoals,
    limits,
    setLimits,
    hidden,
    setHidden,
    period,
    setPeriod,
    slice,
    setSlice,
    search,
    setSearch,
    filter,
    setFilter,
    detail,
    setDetail,
    goalIndex,
    setGoalIndex,
    advisor,
    setAdvisor,
    step,
    setStep,
    modal,
    setModal,
    toast,
    announce,
    upcoming,
    commitments: commitmentsView,
    paidNames,
    addCommitment,
    removeCommitment,
    togglePaid,
    monthKey,
    week,
    setWeek,
    view,
    isCurrent,
    categoryTotals,
    spent,
    income,
    savings,
    available,
    limit,
    percent,
    sortedTx,
    displayTx,
    monthTx,
    monthSortedTx,
    firstGoal,
    visible,
    money,
    financialSummary,
    currencyCode,
    currencySymbol,
    chatState,
    dispatchChat,
    messages,
    thinking,
    chatError: chatState.error,
    conversationId: chatState.conversationId,
    conversations: chatState.conversations,
    conversationsLoading: chatState.conversationsLoading,
    historyLoading: chatState.historyLoading,
    lastFailedText: chatState.lastFailedText,
    prompt,
    setPrompt,
    unread,
    setUnread,
    voice,
    setVoice,
    send,
    retryLastMessage,
    startNewConversation,
    deleteChatConversation,
    clearChatError,
    loadConversations,
    openConversation,
    loadFinanceData,
    addTransactionRecord,
    addGoalRecord,
    recordGoalSavings,
    removeGoalRecord,
    saveBudgetLimits,
    startVoice,
    openModal,
    closeModal,
    authStatus,
    setAuthStatus,
    authUser,
    setAuthUser,
    authBusy,
    setAuthBusy,
    authError,
    setAuthError,
    authPreview,
    setAuthPreview,
    isAuthenticated,
    isAuthPreview,
    clearAuthError,
    signIn,
    register,
    signOut,
    startAuthPreview,
    financialProfile,
    setFinancialProfile,
    financialDraft,
    setFinancialDraft,
    financialBusy,
    setFinancialBusy,
    financialError,
    setFinancialError,
    saveFinancialProgress,
    saveFinancialProfile,
    finishOnboarding,
    skipOnboarding,
    resetFinancialDraft,
    profileDraft,
    applyProfile,
    syncProfileIdentity,
    authBusyRef,
    restoreStartedRef,
    lastAutosaveRef,
    chatInFlightRef,
  };
}

type NemoStore = ReturnType<typeof useNemoStore>;

const NemoContext = createContext<NemoStore | null>(null);

function NemoProvider({ children }: { children: ReactNode }) {
  const store = useNemoStore();
  return <NemoContext.Provider value={store}>{children}</NemoContext.Provider>;
}

function useNemo() {
  const context = useContext(NemoContext);
  if (!context) {
    throw new Error('useNemo must be used within a NemoProvider');
  }
  return context;
}

export { NemoProvider, useNemo };
