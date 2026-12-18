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

import { authenticatedRequest } from '@/lib/auth-session';
import { formatMoney, getCurrencySymbol, parseMoney } from '@/lib/currency';
import { clearTokens, readTokens, saveTokens } from '@/lib/secure-token-storage';

import type * as ExpoSpeechRecognition from 'expo-speech-recognition';

import {
  baseProfile,
  bills,
  categories,
  dateAt,
  routeToView,
  viewToRoute,
  type Goal,
  type Profile,
  type Tx,
} from '@/constants/data';

type SpeechRecognitionModule = typeof ExpoSpeechRecognition;

// The native module only exists in development/production builds that include
// expo-speech-recognition. Expo Go and older APKs do not, and its static import
// throws at startup - so it is loaded defensively and voice input degrades to a
// friendly message instead of crashing the app.
const loadSpeechRecognition = (): SpeechRecognitionModule | null => {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('expo-speech-recognition') as SpeechRecognitionModule;
  } catch {
    return null;
  }
};

type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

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
  const [paid, setPaid] = useState<string[]>([]);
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

  const { messages, thinking } = chatState;

  const isAuthenticated = authStatus === 'authenticated' && authUser !== null;
  const isAuthPreview = authPreview;

  const view = routeToView[pathname] ?? 'Home';
  const isCurrent = period === 0;

  const categoryTotals = useMemo(
    () =>
      categories.map((category, i) =>
        isCurrent && tx.length > 0
          ? tx.filter((item) => item.category === category.name && item.amount < 0).reduce((sum, item) => sum - item.amount, 0)
          : 0,
      ),
    [isCurrent, tx],
  );
  const spent = categoryTotals.reduce((sum, value) => sum + value, 0);
  const income = isCurrent && financialProfile?.monthlyIncome
    ? financialProfile.monthlyIncome + tx.filter((item) => item.amount > 0 && item.id !== 3).reduce((sum, item) => sum + item.amount, 0)
    : financialProfile?.monthlyIncome ?? profile?.income ?? 0;
  const savings = isCurrent && financialProfile?.monthlySavingsTarget !== undefined
    ? financialProfile.monthlySavingsTarget
    : profile?.savings ?? 0;
  const available = income - spent - savings;
  const limit = limits.reduce((sum, value) => sum + value, 0);
  const percent = Math.round((spent / Math.max(limit, 1)) * 100);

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
  const upcoming = bills.filter((bill) => !paid.includes(bill.name));

  const go = useCallback(
    (next: string) => {
      setModal('');
      if (next === 'Home' && authPreview) setAuthPreview(false);
      const href = viewToRoute[next] ?? '/';
      router.push(href as any);
      if (Platform.OS === 'web' && typeof window !== 'undefined') window.scrollTo(0, 0);
    },
    [authPreview, router],
  );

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
      speech.ExpoSpeechRecognitionModule.addListener('result', (event) => {
        if (!event.isFinal) return;
        const transcript = event.results[0]?.transcript;
        if (transcript) voiceCallbackRef.current?.(transcript);
      }),
      speech.ExpoSpeechRecognitionModule.addListener('end', () => setVoice(false)),
      speech.ExpoSpeechRecognitionModule.addListener('error', (event) => {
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

      const module = speech.ExpoSpeechRecognitionModule;

      if (voice) {
        module.stop();
        return;
      }
      const permission = await module.requestPermissionsAsync();
      if (!permission.granted) {
        announce('Microphone permission is needed for voice input.');
        return;
      }
      if (!module.isRecognitionAvailable()) {
        announce('Speech recognition is not available on this device. You can type instead.');
        return;
      }
      voiceCallbackRef.current = onResult;
      setVoice(true);
      module.start({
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

    try {
      return await action();
    } finally {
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

  const signIn = useCallback(
    async (input: LoginInput): Promise<void> => {
      await runAuthAction(async () => {
        const session = await api.login(input);
        await saveTokens(session);
        setAuthPreview(false);
        setAuthStatus('authenticated');
        const saved = await loadFinancialProfile();
        applySessionProfile(session.user, saved);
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
        setAuthStatus('authenticated');
        setFinancialProfile(null);
        resetFinancialDraft();
        setStep(0);
        applySessionProfile(session.user, null);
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
      setPaid([]);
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
    (next: string) => {
      setAuthPreview(true);
      setAuthError('');
      go(next);
    },
    [go],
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

  const finishOnboarding = useCallback(async (): Promise<void> => {
    if (financialBusy) return;
    if (!isAuthenticated || isAuthPreview) {
      go('Home');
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
  }, [announce, applySessionProfile, authUser, financialBusy, financialDraft, go, isAuthPreview, isAuthenticated]);

  const skipOnboarding = useCallback(() => {
    go('Home');
  }, [go]);

  useEffect(() => {
    if (restoreStartedRef.current) return;
    restoreStartedRef.current = true;

    (async () => {
      const stored = await readTokens();
      if (!stored) {
        setAuthStatus('unauthenticated');
        return;
      }
      try {
        const user = await authenticatedRequest((token) => api.me(token));
        setAuthUser(user);
        setAuthStatus('authenticated');
        const saved = await loadFinancialProfile();
        applySessionProfile(user, saved);
      } catch {
        await clearTokens();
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
    paid,
    setPaid,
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
    startVoice,
    go,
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
