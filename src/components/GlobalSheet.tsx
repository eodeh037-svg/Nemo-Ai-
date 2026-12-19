import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';

import { C, s } from '@/constants/design';
import {
  advisors,
  categories,
  dateAt,
  localDate,
  prettyDate,
} from '@/constants/data';
import { PAY_FREQUENCIES } from '@/lib/api';
import { parseMoney } from '@/lib/currency';
import { Icon } from '@/components/Icon';
import { Nemo } from '@/components/Nemo';
import {
  Button,
  DateInput,
  Field,
  Input,
  LinkButton,
  Select,
  ToggleRow,
  T,
} from '@/components/ui';
import { useNemo } from '@/context/NemoContext';

const titles: Record<string, string> = {
  'add transaction': 'Add transaction',
  'transaction detail': 'Transaction details',
  'new goal': 'Create a savings goal',
  'add savings': 'Add savings',
  bills: 'Upcoming bills',
  notifications: 'Notifications',
  limits: 'Edit category limits',
  advisor: 'Advisor details',
  account: 'Account management',
  'confirm sign out': 'Sign out?',
  'conversation history': 'Conversation history',
  milestone: 'Milestone reached',
  'financial profile': 'Financial profile',
  'personal information': 'Personal information',
  'notification settings': 'Notification settings',
  'security settings': 'Security settings',
};

function AddTransactionForm({ close }: { close: () => void }) {
  const { setPeriod, announce, currencySymbol, addTransactionRecord } = useNemo();
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(categories[0].name);
  const [date, setDate] = useState(dateAt(new Date().getDate()));
  const [saving, setSaving] = useState(false);
  const lastDay = dateAt(new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate());

  const save = async () => {
    if (saving) return;
    if (!name.trim()) return announce('Enter a transaction name.');
    if (!(Number(amount) > 0)) return announce('Enter an amount greater than zero.');
    if (!date || date < dateAt(1) || date > lastDay) return announce('Choose a date in the current month.');
    setSaving(true);
    try {
      const saved = await addTransactionRecord({
        name: name.trim(),
        category,
        amount: Number(amount) * (category === 'Income' ? 1 : -1),
        date,
      });
      if (!saved) return;
      setPeriod(0);
      close();
      announce('Transaction added.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={{ gap: 12 }}>
      <Field label="Transaction name">
        <Input value={name} onChangeText={setName} />
      </Field>
      <Field label={`Amount (${currencySymbol})`}>
        <Input value={amount} onChangeText={setAmount} keyboardType="numeric" />
      </Field>
      <Field label="Category">
        <Select
          value={category}
          options={[...categories.map((item) => item.name), 'Income']}
          onChange={setCategory}
        />
      </Field>
      <Field label="Date">
        <DateInput value={date} onChange={setDate} />
      </Field>
      <Button disabled={saving} onPress={() => void save()}>
        {saving ? 'Saving…' : 'Save transaction'}
      </Button>
    </View>
  );
}

function NewGoalForm({ close }: { close: () => void }) {
  const { announce, currencySymbol, addGoalRecord } = useNemo();
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [saved, setSaved] = useState('0');
  const [date, setDate] = useState('');
  const [saving, setSaving] = useState(false);
  const today = localDate(new Date());

  const save = async () => {
    if (saving) return;
    if (!name.trim()) return announce('Enter a goal name.');
    if (!(Number(target) > 0)) return announce('Enter a target greater than zero.');
    if (!(Number(saved) >= 0)) return announce('Enter a saved amount of zero or more.');
    if (!date || date < today) return announce('Choose today or a later date.');
    setSaving(true);
    try {
      const created = await addGoalRecord({
        name: name.trim(),
        target: Number(target),
        saved: Number(saved),
        date,
      });
      if (!created) return;
      close();
      announce('Savings goal created.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={{ gap: 12 }}>
      <Field label="Goal name">
        <Input value={name} onChangeText={setName} />
      </Field>
      <Field label={`Target amount (${currencySymbol})`}>
        <Input value={target} onChangeText={setTarget} keyboardType="numeric" />
      </Field>
      <Field label={`Already saved (${currencySymbol})`}>
        <Input value={saved} onChangeText={setSaved} keyboardType="numeric" />
      </Field>
      <Field label="Target date">
        <DateInput value={date} onChange={setDate} placeholder="YYYY-MM-DD" />
      </Field>
      <Button disabled={saving} onPress={() => void save()}>
        {saving ? 'Saving…' : 'Create goal'}
      </Button>
    </View>
  );
}

function AddSavingsForm({ close }: { close: () => void }) {
  const { goals, goalIndex, setModal, announce, currencySymbol, recordGoalSavings } = useNemo();
  const [amount, setAmount] = useState('');
  const [saving, setSaving] = useState(false);
  const goal = goals[goalIndex];

  const save = async () => {
    if (saving) return;
    if (!(Number(amount) > 0)) return announce('Enter an amount greater than zero.');
    const reached = goal && goal.saved < goal.target && goal.saved + Number(amount) >= goal.target;
    setSaving(true);
    try {
      const recorded = await recordGoalSavings(goalIndex, Number(amount));
      if (!recorded) return;
      setModal(reached ? 'milestone' : '');
      announce(reached ? 'Savings milestone reached!' : 'Savings progress updated.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={{ gap: 12 }}>
      <T size={14} color={C.muted}>Log progress for {goal?.name}. This doesn’t move money.</T>
      <Field label={`Amount (${currencySymbol})`}>
        <Input value={amount} onChangeText={setAmount} keyboardType="numeric" />
      </Field>
      <Button disabled={saving} onPress={() => void save()}>
        {saving ? 'Saving…' : 'Record savings'}
      </Button>
    </View>
  );
}

function LimitsForm({ close }: { close: () => void }) {
  const { limits, announce, currencySymbol, saveBudgetLimits } = useNemo();
  const [values, setValues] = useState<Record<string, string>>(
    Object.fromEntries(categories.map((category, i) => [category.name, String(limits[i] ?? 0)])),
  );
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (saving) return;
    const next = categories.map((category) => Number(values[category.name]));
    if (next.some((value) => !Number.isFinite(value) || value < 0)) {
      announce('Enter a limit of zero or more for each category.');
      return;
    }
    setSaving(true);
    try {
      const saved = await saveBudgetLimits(next);
      if (!saved) return;
      close();
      announce('Budget limits saved.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={{ gap: 12 }}>
      {categories.map((category) => (
        <Field key={category.name} label={`${category.name} limit (${currencySymbol})`}>
          <Input
            value={values[category.name]}
            onChangeText={(value) => setValues((current) => ({ ...current, [category.name]: value }))}
            keyboardType="numeric"
          />
        </Field>
      ))}
      <Button disabled={saving} onPress={() => void save()}>
        {saving ? 'Saving…' : 'Save limits'}
      </Button>
    </View>
  );
}

function CommitmentsForm() {
  const { commitments, addCommitment, removeCommitment, togglePaid, visible, announce, currencySymbol } =
    useNemo();
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDay, setDueDay] = useState('1');

  const save = () => {
    if (!name.trim()) return announce('Enter a commitment name.');
    if (!(Number(amount) > 0)) return announce('Enter an amount greater than zero.');
    const day = Number(dueDay);
    if (!Number.isInteger(day) || day < 1 || day > 31) return announce('Enter a due day between 1 and 31.');
    addCommitment({ name: name.trim(), amount: Number(amount), dueDay: day });
    setName('');
    setAmount('');
    setDueDay('1');
    announce('Commitment added.');
  };

  return (
    <View style={{ gap: 8 }}>
      {commitments.length ? (
        commitments.map((item) => (
          <View
            key={item.id}
            style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8, borderRadius: 12, backgroundColor: C.paper, padding: 12 }}
          >
            <View style={{ flex: 1, minWidth: 120 }}>
              <T size={14} weight={700}>{item.name}</T>
              <T size={14} color={C.muted}>{prettyDate(item.date)} · {visible(item.amount)}</T>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Button
                variant="secondary"
                onPress={() => {
                  togglePaid(item.name);
                  announce('Commitment status updated.');
                }}
              >
                {item.isPaid ? 'Paid · undo' : 'Mark as paid'}
              </Button>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Remove ${item.name}`}
                onPress={() => {
                  removeCommitment(item.id);
                  announce('Commitment removed.');
                }}
                style={{ minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: C.paper }}
              >
                <Icon name="close" size={14} color={C.muted} />
              </Pressable>
            </View>
          </View>
        ))
      ) : (
        <T size={14} color={C.muted}>No commitments yet. Add your recurring bills below.</T>
      )}

      <Field label="Commitment name">
        <Input value={name} onChangeText={setName} placeholder="e.g. Internet subscription" />
      </Field>
      <Field label={`Amount (${currencySymbol})`}>
        <Input value={amount} onChangeText={setAmount} keyboardType="numeric" />
      </Field>
      <Field label="Due day of the month (1-31)">
        <Input value={dueDay} onChangeText={setDueDay} keyboardType="numeric" />
      </Field>
      <Button onPress={save}>Add commitment</Button>
      <T size={14} color={C.muted}>
        This updates reminders only; no payment is made. Paid marks reset at the start of each month.
      </T>
    </View>
  );
}

function ProfileForm({ mode, close }: { mode: 'personal information' | 'financial profile'; close: () => void }) {
  const {
    authUser,
    profile,
    financialProfile,
    financialDraft,
    setFinancialDraft,
    financialBusy,
    saveFinancialProfile,
    announce,
    currencySymbol,
  } = useNemo();

  useEffect(() => {
    if (mode !== 'financial profile') return;
    if (financialProfile) {
      // Seed the editor from the saved profile so edits are real, not stale defaults.
      setFinancialDraft({
        currency: financialProfile.currency,
        monthlyIncome: financialProfile.monthlyIncome === 0 ? '' : String(financialProfile.monthlyIncome),
        monthlyFixedExpenses: financialProfile.monthlyFixedExpenses === 0 ? '' : String(financialProfile.monthlyFixedExpenses),
        monthlyVariableExpenses: financialProfile.monthlyVariableExpenses === 0 ? '' : String(financialProfile.monthlyVariableExpenses),
        monthlySavingsTarget: financialProfile.monthlySavingsTarget === 0 ? '' : String(financialProfile.monthlySavingsTarget),
        payFrequency: (financialProfile.payFrequency as any) ?? 'monthly',
        financialGoals: financialProfile.financialGoals ?? [],
        financialChallenges: financialProfile.financialChallenges ?? [],
        name: authUser?.name ?? profile?.name ?? '',
        email: authUser?.email ?? profile?.email ?? '',
      });
    }
  }, [authUser?.email, authUser?.name, financialProfile, mode, profile?.email, profile?.name, setFinancialDraft]);

  if (mode === 'personal information') {
    return (
      <View style={{ gap: 12 }}>
        <Field label="Name">
          <Input value={authUser?.name ?? profile?.name ?? ''} editable={false} />
        </Field>
        <Field label="Email">
          <Input value={authUser?.email ?? profile?.email ?? ''} editable={false} />
        </Field>
        <T size={13} color={C.muted}>
          Your account details are stored securely. Contact support if you need to change them.
        </T>
        <Button variant="secondary" onPress={close}>Close</Button>
      </View>
    );
  }

  const save = async () => {
    const income = parseMoney(financialDraft.monthlyIncome);
    if (income === null || income < 0) return announce('Enter a valid monthly income.');
    const fixed = parseMoney(financialDraft.monthlyFixedExpenses || '0') ?? 0;
    const variable = parseMoney(financialDraft.monthlyVariableExpenses || '0') ?? 0;
    const savings = parseMoney(financialDraft.monthlySavingsTarget || '0') ?? 0;
    if (fixed < 0 || variable < 0 || savings < 0) return announce('Amounts can’t be negative.');
    const ok = await saveFinancialProfile();
    if (ok) close();
  };

  return (
    <View style={{ gap: 12 }}>
      <Field label={`Monthly income (${currencySymbol})`}>
        <Input
          value={financialDraft.monthlyIncome}
          onChangeText={(value) => setFinancialDraft({ ...financialDraft, monthlyIncome: value })}
          keyboardType="numeric"
          placeholder="0"
        />
      </Field>
      <Field label="Pay frequency">
        <Select
          value={financialDraft.payFrequency}
          options={[...PAY_FREQUENCIES]}
          onChange={(value) => setFinancialDraft({ ...financialDraft, payFrequency: value as any })}
        />
      </Field>
      <Field label={`Fixed monthly expenses (${currencySymbol})`}>
        <Input
          value={financialDraft.monthlyFixedExpenses}
          onChangeText={(value) => setFinancialDraft({ ...financialDraft, monthlyFixedExpenses: value })}
          keyboardType="numeric"
          placeholder="0"
        />
      </Field>
      <Field label={`Variable monthly expenses (${currencySymbol})`}>
        <Input
          value={financialDraft.monthlyVariableExpenses}
          onChangeText={(value) => setFinancialDraft({ ...financialDraft, monthlyVariableExpenses: value })}
          keyboardType="numeric"
          placeholder="0"
        />
      </Field>
      <Field label={`Monthly savings target (${currencySymbol})`}>
        <Input
          value={financialDraft.monthlySavingsTarget}
          onChangeText={(value) => setFinancialDraft({ ...financialDraft, monthlySavingsTarget: value })}
          keyboardType="numeric"
          placeholder="0"
        />
      </Field>
      <Field label="Financial goals (comma separated)">
        <Input
          value={financialDraft.financialGoals.join(', ')}
          onChangeText={(value) => setFinancialDraft({ ...financialDraft, financialGoals: value.split(',').map((s) => s.trim()).filter(Boolean) })}
          placeholder="Emergency fund, Rent"
        />
      </Field>
      <Field label="Financial challenges (comma separated)">
        <Input
          value={financialDraft.financialChallenges.join(', ')}
          onChangeText={(value) => setFinancialDraft({ ...financialDraft, financialChallenges: value.split(',').map((s) => s.trim()).filter(Boolean) })}
          placeholder="Irregular income, Overspending"
        />
      </Field>
      <Button disabled={financialBusy} onPress={() => void save()}>
        {financialBusy ? 'Saving…' : 'Save changes'}
      </Button>
      <Button variant="secondary" onPress={close}>Cancel</Button>
    </View>
  );
}

export function GlobalSheet() {
  const {
    modal,
    closeModal,
    detail,
    visible,
    upcoming,
    announce,
    advisor,
    settings,
    setSettings,
    hidden,
    setHidden,
    setModal,
    setAuthPreview,
    isAuthenticated,
    isAuthPreview,
    authUser,
    authBusy,
    startAuthPreview,
    signOut,
    conversations,
    conversationsLoading,
    historyLoading,
    chatError,
    conversationId,
    loadConversations,
    openConversation,
    startNewConversation,
    deleteChatConversation,
  } = useNemo();
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const isMobile = width < 640;
  const title = titles[modal] ?? modal.replace(/^./, (character) => character.toUpperCase());

  useEffect(() => {
    if (modal !== 'conversation history' || !isAuthenticated || isAuthPreview) return;
    void loadConversations();
  }, [isAuthPreview, isAuthenticated, loadConversations, modal]);

  const content = () => {
    if (modal === 'add transaction') return <AddTransactionForm close={closeModal} />;
    if (modal === 'transaction detail' && detail) {
      return (
        <View style={{ gap: 12 }}>
          <T display size={30} weight={800}>
            {detail.amount > 0 ? '+' : '−'}{visible(Math.abs(detail.amount))}
          </T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            <T size={14} weight={700}>{detail.name}</T>
            <T size={14}> · {detail.category}</T>
          </View>
          <T size={14} color={C.muted}>{prettyDate(detail.date)}</T>
          <Button variant="secondary" onPress={closeModal}>Done</Button>
        </View>
      );
    }
    if (modal === 'new goal') return <NewGoalForm close={closeModal} />;
    if (modal === 'add savings') return <AddSavingsForm close={closeModal} />;
    if (modal === 'milestone') {
      return (
        <View style={{ alignItems: 'center', gap: 12 }}>
          <Nemo mood="celebrating" size={160} />
          <T size={14} weight={700}>You reached your goal!</T>
          <Button onPress={closeModal}>Keep it up</Button>
        </View>
      );
    }
    if (modal === 'bills') return <CommitmentsForm />;
    if (modal === 'limits') return <LimitsForm close={closeModal} />;
    if (modal === 'notifications') {
      return (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 12, backgroundColor: C.paper, padding: 12 }}>
          <Nemo mood="surprised" size={80} />
          <View style={{ flex: 1 }}>
            <T size={14} weight={700}>{upcoming.length ? 'Upcoming commitments' : 'You’re all caught up'}</T>
            <T size={14} color={C.muted}>
              {upcoming.length
                ? `${upcoming.length} commitment${upcoming.length === 1 ? ' is' : 's are'} left this month.`
                : 'No unpaid commitments this month.'}
            </T>
            <LinkButton onPress={() => setModal('bills')}>Manage commitments</LinkButton>
          </View>
        </View>
      );
    }
    if (modal === 'advisor') {
      const person = advisors[advisor];
      return (
        <View style={{ gap: 12 }}>
          <T size={14} weight={700}>{person.name}</T>
          <T size={14} color={C.muted}>{person.bio}</T>
          <T size={14} color={C.muted}>Sample listing. Contact details and booking aren’t available.</T>
          <Button variant="secondary" onPress={closeModal}>Back to advisors</Button>
        </View>
      );
    }
    if (modal === 'financial profile' || modal === 'personal information') {
      return <ProfileForm mode={modal} close={closeModal} />;
    }
    if (modal === 'notification settings' || modal === 'security settings') {
      const rows =
        modal === 'security settings'
          ? ([['privacy', 'Hide balances']] as const)
          : ([['reminders', 'Bill reminders'], ['insights', 'Weekly insights']] as const);
      return (
        <View style={{ gap: 8 }}>
          {rows.map(([key, label]) => (
            <ToggleRow
              key={key}
              label={label}
              checked={key === 'privacy' ? hidden : settings[key as 'reminders' | 'insights']}
              onChange={(checked) => {
                if (key === 'privacy') setHidden(checked);
                else setSettings({ ...settings, [key]: checked });
              }}
            />
          ))}
          <T size={14} color={C.muted}>
            {modal === 'security settings'
              ? 'Balances can be hidden from view. Your saved financial profile is unaffected.'
              : 'Preferences are previewed locally; no notifications are sent.'}
          </T>
        </View>
      );
    }
    if (modal === 'confirm sign out') {
      return (
        <View style={{ gap: 12 }}>
          <T size={14} color={C.muted}>
            You’ll be returned to the welcome screen and asked to sign in again. Your saved data stays on the server; only this device’s session is cleared.
          </T>
          <Button
            disabled={authBusy}
            accessibilityLabel="Confirm sign out"
            onPress={() => void signOut()}
          >
            {authBusy ? 'Signing out…' : 'Yes, sign out'}
          </Button>
          <Button variant="secondary" disabled={authBusy} onPress={() => setModal('account')}>
            Cancel
          </Button>
        </View>
      );
    }
    if (modal === 'account') {
      return (
        <View style={{ gap: 12 }}>
          <T size={14} color={C.muted}>
            {isAuthenticated && !isAuthPreview
              ? `Signed in as ${authUser?.email ?? 'your account'}. Signing out keeps your saved financial profile.`
              : 'You’re using a preview session. You can explore the welcome and sign-in screens without creating an account.'}
          </T>
          {isAuthPreview ? (
            <Button
              onPress={() => {
                setAuthPreview(false);
                router.push('/');
              }}
            >
              Back to dashboard
            </Button>
          ) : (
            <>
              <Button onPress={() => startAuthPreview('/splash')}>Preview welcome flow</Button>
              {isAuthenticated ? (
                <Button variant="secondary" onPress={() => setModal('confirm sign out')}>
                  Sign out
                </Button>
              ) : null}
            </>
          )}
        </View>
      );
    }
    if (modal === 'conversation history') {
      return (
        <View style={{ gap: 12 }}>
          {!isAuthenticated || isAuthPreview ? (
            <T size={14} color={C.muted}>Sign in to load your saved conversations.</T>
          ) : null}
          {chatError ? <T size={14} color={C.danger}>{chatError}</T> : null}

          <Button
            variant="secondary"
            disabled={!isAuthenticated || isAuthPreview || conversationsLoading || historyLoading}
            onPress={() => void loadConversations()}
          >
            {conversationsLoading ? 'Loading conversations…' : 'Refresh conversations'}
          </Button>

          {isAuthenticated && !isAuthPreview && conversations.length === 0 && !conversationsLoading ? (
            <T size={14} color={C.muted}>No saved conversations yet. Ask Nemo a question to start one.</T>
          ) : null}

          {conversations.map((item) => (
            <View
              key={item.id}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: conversationId === item.id ? C.forest : C.line,
                backgroundColor: conversationId === item.id ? C.mint : C.paper,
                paddingVertical: 6,
                paddingHorizontal: 8,
              }}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Open conversation: ${item.title}`}
                disabled={historyLoading}
                onPress={() => {
                  void openConversation(item.id);
                  closeModal();
                }}
                style={{ flex: 1, minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 }}
              >
                <T size={14} weight={700} numberOfLines={1}>{item.title}</T>
                <T size={12} color={C.muted}>{prettyDate(localDate(new Date(item.lastMessageAt)))}</T>
              </Pressable>
              <Button
                variant="secondary"
                accessibilityLabel={`Delete conversation: ${item.title}`}
                disabled={historyLoading}
                onPress={() => void deleteChatConversation(item.id)}
                style={{ minHeight: 40, paddingHorizontal: 10 }}
              >
                <T size={13} weight={700} color={C.danger}>Delete</T>
              </Button>
            </View>
          ))}

          <Button
            variant="secondary"
            onPress={() => {
              startNewConversation();
              closeModal();
              announce('Started a new conversation.');
            }}
          >
            Start a new conversation
          </Button>
          <Button variant="secondary" onPress={closeModal}>Return to conversation</Button>
        </View>
      );
    }
    return null;
  };

  if (!modal) return null;

  return (
    <Modal visible transparent animationType="none" onRequestClose={closeModal} statusBarTranslucent>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Close sheet"
        onPress={closeModal}
        style={{ flex: 1, backgroundColor: 'rgba(17,45,37,0.5)', justifyContent: isMobile ? 'flex-end' : 'center', alignItems: 'center' }}
      >
        <Pressable
          onPress={() => {}}
          style={{ width: isMobile ? width : Math.min(width * 0.94, 480), maxHeight: height * 0.9 }}
        >
          <View
            style={[
              s.panel,
              {
                maxHeight: height * 0.9,
                borderRadius: isMobile ? 26 : 26,
                borderBottomLeftRadius: isMobile ? 0 : 26,
                borderBottomRightRadius: isMobile ? 0 : 26,
                padding: isMobile ? 20 : 24,
              },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 16 }}>
              <T display size={20} weight={800}>{title}</T>
              <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={closeModal} style={{ width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="close" size={20} color={C.ink} />
              </Pressable>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 4 }}>
              {content()}
            </ScrollView>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
