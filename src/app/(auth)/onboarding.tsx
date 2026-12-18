import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { AuthCard } from '@/components/AuthCard';
import { CurrencySelector } from '@/components/CurrencySelector';
import { Icon } from '@/components/Icon';
import { Nemo } from '@/components/Nemo';
import { Button, Field, Input, Progress, T } from '@/components/ui';
import { C } from '@/constants/design';
import { PAY_FREQUENCIES, type PayFrequency } from '@/lib/api';
import { formatMoney, getCurrencySymbol, isIsoCurrencyCode, parseMoney } from '@/lib/currency';
import { useNemo } from '@/context/NemoContext';

const TOTAL_STEPS = 8;

const steps = [
  {
    title: 'What currency do you use?',
    caption: 'We’ll show your amounts in this currency. Nothing is converted.',
  },
  {
    title: 'What is your monthly income?',
    caption: 'An estimate is fine. You can change it any time.',
  },
  {
    title: 'How often do you receive income?',
    caption: 'This helps Nemo understand your cash flow.',
  },
  {
    title: 'What are your fixed monthly expenses?',
    caption: 'Rent, subscriptions, and other regular commitments.',
  },
  {
    title: 'What do you spend on other expenses?',
    caption: 'A typical monthly estimate for food, transport, and extras.',
  },
  {
    title: 'How much would you like to save monthly?',
    caption: 'Pick an amount that feels realistic, not perfect.',
  },
  {
    title: 'What are your financial goals?',
    caption: 'Choose any that apply, or add your own.',
  },
  {
    title: 'What are your biggest financial challenges?',
    caption: 'Choose any that apply, or add your own.',
  },
];

const payFrequencyOptions: { value: PayFrequency; label: string }[] = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'biweekly', label: 'Every two weeks' },
  { value: 'twice_monthly', label: 'Twice a month' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'irregular', label: 'Irregular' },
];

const goalOptions = ['Build an emergency fund', 'Buy a home', 'Pay off debt', 'Invest', 'Travel', 'Save for a car'];
const challengeOptions = [
  'Tracking expenses',
  'Overspending',
  'Irregular income',
  'High debt',
  'No emergency fund',
  'Staying consistent',
];

const amountKeys = [
  'monthlyIncome',
  'monthlyFixedExpenses',
  'monthlyVariableExpenses',
  'monthlySavingsTarget',
] as const;
type AmountKey = (typeof amountKeys)[number];

function QuestionLabel({ text, required }: { text: string; required: boolean }) {
  return (
    <View style={{ gap: 6 }}>
      <T display size={19} weight={800}>
        {text}
      </T>
      <View style={{ alignSelf: 'flex-start', borderRadius: 999, backgroundColor: required ? '#fdece7' : C.paper, paddingHorizontal: 8, paddingVertical: 3 }}>
        <T size={11} weight={800} color={required ? C.danger : C.muted}>
          {required ? 'REQUIRED' : 'OPTIONAL · LEAVE BLANK FOR 0'}
        </T>
      </View>
    </View>
  );
}

function AmountField({
  label,
  value,
  currency,
  onChange,
}: {
  label: string;
  value: string;
  currency: string;
  onChange: (value: string) => void;
}) {
  const parsed = parseMoney(value);
  return (
    <Field label={`${label} (${getCurrencySymbol(currency)})`}>
      <Input
        value={value}
        onChangeText={onChange}
        keyboardType="numeric"
        placeholder="0"
        accessibilityLabel={`${label} in ${currency}`}
      />
      {value.trim() && parsed !== null ? (
        <T size={13} color={C.muted}>Shown as {formatMoney(parsed, currency)}</T>
      ) : null}
    </Field>
  );
}

function MultiAnswerField({
  options,
  selected,
  onToggle,
  onAdd,
  placeholder,
}: {
  options: string[];
  selected: string[];
  onToggle: (value: string) => void;
  onAdd: (value: string) => void;
  placeholder: string;
}) {
  const [custom, setCustom] = useState('');
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {options.map((option) => {
          const active = selected.includes(option);
          return (
            <Pressable
              key={option}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: active }}
              accessibilityLabel={option}
              onPress={() => onToggle(option)}
              style={({ hovered, pressed }: any) => [
                {
                  minHeight: 44,
                  flexDirection: 'row',
                  alignItems: 'center',
                  borderRadius: 999,
                  borderWidth: 1,
                  borderColor: active ? C.forest : C.line,
                  backgroundColor: active ? C.mint : C.white,
                  paddingHorizontal: 12,
                },
                hovered && !active && { borderColor: '#9bc8b5' },
                pressed && { opacity: 0.75 },
              ]}
            >
              {active ? <Icon name="check" size={14} color={C.forest} /> : null}
              <T size={13} weight={700} color={active ? C.forest : C.ink}>{option}</T>
            </Pressable>
          );
        })}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Input
            value={custom}
            onChangeText={setCustom}
            placeholder={placeholder}
            accessibilityLabel={placeholder}
            onSubmitEditing={() => {
              const value = custom.trim();
              if (!value) return;
              onAdd(value);
              setCustom('');
            }}
          />
        </View>
        <Button
          variant="secondary"
          accessibilityLabel="Add answer"
          disabled={!custom.trim()}
          onPress={() => {
            const value = custom.trim();
            if (!value) return;
            onAdd(value);
            setCustom('');
          }}
        >
          Add
        </Button>
      </View>
      {selected.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {selected.map((answer) => (
            <Pressable
              key={answer}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${answer}`}
              onPress={() => onToggle(answer)}
              style={{
                minHeight: 36,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                borderRadius: 10,
                backgroundColor: C.paper,
                paddingHorizontal: 10,
              }}
            >
              <T size={13} color={C.muted}>{answer}</T>
              <Icon name="close" size={12} color={C.muted} />
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

export default function OnboardingScreen() {
  const {
    step,
    setStep,
    financialDraft,
    setFinancialDraft,
    financialBusy,
    financialError,
    saveFinancialProgress,
    finishOnboarding,
    skipOnboarding,
    announce,
    startVoice,
    voice,
    isAuthPreview,
  } = useNemo();
  const [navigating, setNavigating] = useState(false);
  const busy = financialBusy || navigating;
  const currency = financialDraft.currency;
  const current = steps[Math.min(step, steps.length - 1)];

  const setAmount = (key: AmountKey, value: string) =>
    setFinancialDraft((draft) => ({ ...draft, [key]: value }));

  const toggleAnswer = (key: 'financialGoals' | 'financialChallenges', value: string) =>
    setFinancialDraft((draft) => ({
      ...draft,
      [key]: draft[key].includes(value) ? draft[key].filter((item) => item !== value) : [...draft[key], value],
    }));

  const addAnswer = (key: 'financialGoals' | 'financialChallenges', value: string) =>
    setFinancialDraft((draft) =>
      draft[key].includes(value) ? draft : { ...draft, [key]: [...draft[key], value] },
    );

  const validate = (): string | null => {
    if (step === 0 && !isIsoCurrencyCode(currency)) return 'Choose a valid currency.';
    if (step === 1) {
      const income = parseMoney(financialDraft.monthlyIncome);
      if (income === null || income <= 0 || !Number.isFinite(income)) return 'Enter a monthly income greater than zero.';
    }
    if (step === 2 && !PAY_FREQUENCIES.includes(financialDraft.payFrequency)) return 'Choose how often you receive income.';
    if (amountKeys.slice(1).some((key) => {
      const value = financialDraft[key].trim();
      if (!value) return false;
      const parsed = parseMoney(value);
      return parsed === null || parsed < 0 || !Number.isFinite(parsed);
    })) {
      return 'Enter amounts of zero or more.';
    }
    return null;
  };

  const goToStep = async (target: number) => {
    if (busy) return;
    const problem = validate();
    if (problem) {
      announce(problem);
      return;
    }
    setNavigating(true);
    try {
      const saved = await saveFinancialProgress(target);
      if (saved) setStep(target);
    } finally {
      setNavigating(false);
    }
  };

  const finish = async () => {
    if (busy) return;
    const problem = validate();
    if (problem) {
      announce(problem);
      return;
    }
    setNavigating(true);
    try {
      await finishOnboarding();
    } finally {
      setNavigating(false);
    }
  };

  const handleVoice = (text: string) => {
    if ([1, 3, 4, 5].includes(step)) {
      const amount = parseMoney(text);
      const key = amountKeys[step === 1 ? 0 : step - 2];
      if (amount === null) return announce('I couldn’t hear a number. Please type the amount.');
      setAmount(key, String(amount));
      return;
    }
    if (step === 6) return addAnswer('financialGoals', text.trim());
    if (step === 7) return addAnswer('financialChallenges', text.trim());
    announce('Pick an option for this step.');
  };

  return (
    <AuthCard>
      <View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <T size={14} weight={700} color={C.muted}>STEP {step + 1} OF {TOTAL_STEPS}</T>
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={skipOnboarding}
            style={{ minHeight: 44, justifyContent: 'center' }}
          >
            <T size={14} weight={700} color={C.muted}>Skip setup</T>
          </Pressable>
        </View>
        <Progress value={((step + 1) * 100) / TOTAL_STEPS} />
        <Nemo mood={step === 1 || step === 4 ? 'thinking' : 'helping'} size={96} />
        <T display size={24} weight={800} style={{ marginBottom: 8 }}>
          {current.title}
        </T>
        <T size={14} color={C.muted} style={{ marginBottom: 16 }}>
          {current.caption}
        </T>

        <View style={{ gap: 16 }}>
          {step === 0 ? (
            <View style={{ gap: 10 }}>
              <QuestionLabel text="Preferred currency" required />
              <CurrencySelector
                value={currency}
                onChange={(code) => setFinancialDraft((draft) => ({ ...draft, currency: code }))}
              />
              <T size={13} color={C.muted}>
                NGN is suggested to get you started. You can choose any ISO 4217 currency — amounts are shown, never converted.
              </T>
            </View>
          ) : null}

          {step === 1 ? (
            <View style={{ gap: 10 }}>
              <QuestionLabel text="Monthly income" required />
              <AmountField
                label="Income"
                value={financialDraft.monthlyIncome}
                currency={currency}
                onChange={(value) => setAmount('monthlyIncome', value)}
              />
            </View>
          ) : null}

          {step === 2 ? (
            <View style={{ gap: 10 }}>
              <QuestionLabel text="Income frequency" required />
              <View style={{ gap: 8 }}>
                {[0, 2, 4].map((index) => (
                  <View key={index} style={{ flexDirection: 'row', gap: 8 }}>
                    {payFrequencyOptions.slice(index, index + 2).map((option) => {
                      const active = financialDraft.payFrequency === option.value;
                      return (
                        <Button
                          key={option.value}
                          variant="secondary"
                          accessibilityLabel={option.label}
                          style={{
                            flex: 1,
                            backgroundColor: active ? C.mint : C.white,
                            borderColor: active ? C.forest : C.line,
                          }}
                          onPress={() => setFinancialDraft((draft) => ({ ...draft, payFrequency: option.value }))}
                        >
                          {option.label}
                        </Button>
                      );
                    })}
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {step === 3 ? (
            <View style={{ gap: 10 }}>
              <QuestionLabel text="Fixed monthly expenses" required={false} />
              <AmountField
                label="Fixed expenses"
                value={financialDraft.monthlyFixedExpenses}
                currency={currency}
                onChange={(value) => setAmount('monthlyFixedExpenses', value)}
              />
            </View>
          ) : null}

          {step === 4 ? (
            <View style={{ gap: 10 }}>
              <QuestionLabel text="Other monthly expenses" required={false} />
              <AmountField
                label="Other expenses"
                value={financialDraft.monthlyVariableExpenses}
                currency={currency}
                onChange={(value) => setAmount('monthlyVariableExpenses', value)}
              />
            </View>
          ) : null}

          {step === 5 ? (
            <View style={{ gap: 10 }}>
              <QuestionLabel text="Monthly savings target" required={false} />
              <AmountField
                label="Savings target"
                value={financialDraft.monthlySavingsTarget}
                currency={currency}
                onChange={(value) => setAmount('monthlySavingsTarget', value)}
              />
            </View>
          ) : null}

          {step === 6 ? (
            <View style={{ gap: 10 }}>
              <QuestionLabel text="Financial goals" required={false} />
              <MultiAnswerField
                options={goalOptions}
                selected={financialDraft.financialGoals}
                onToggle={(value) => toggleAnswer('financialGoals', value)}
                onAdd={(value) => addAnswer('financialGoals', value)}
                placeholder="Add another goal"
              />
            </View>
          ) : null}

          {step === 7 ? (
            <View style={{ gap: 10 }}>
              <QuestionLabel text="Financial challenges" required={false} />
              <MultiAnswerField
                options={challengeOptions}
                selected={financialDraft.financialChallenges}
                onToggle={(value) => toggleAnswer('financialChallenges', value)}
                onAdd={(value) => addAnswer('financialChallenges', value)}
                placeholder="Add another challenge"
              />
            </View>
          ) : null}

          {[1, 3, 4, 5, 6, 7].includes(step) ? (
            <Button
              variant="secondary"
              disabled={busy}
              onPress={() => startVoice(handleVoice)}
            >
              <Icon name="mic" size={17} color={C.ink} />
              <T size={14} weight={700}>{voice ? 'Listening…' : 'Use voice input'}</T>
            </Button>
          ) : null}

          {financialError ? (
            <T size={13} color={C.danger}>{financialError}</T>
          ) : null}
          {isAuthPreview ? (
            <T size={13} color={C.muted}>Preview mode: answers stay in this session and are not saved to an account.</T>
          ) : null}

          <View style={{ flexDirection: 'row', gap: 8 }}>
            {step > 0 ? (
              <Button
                variant="secondary"
                disabled={busy}
                onPress={() => {
                  setNavigating(true);
                  void saveFinancialProgress(step - 1).finally(() => setNavigating(false));
                  setStep(step - 1);
                }}
              >
                Back
              </Button>
            ) : null}
            <Button
              style={{ flex: 1 }}
              disabled={busy}
              onPress={() => (step === TOTAL_STEPS - 1 ? void finish() : void goToStep(step + 1))}
            >
              <T size={14} weight={700} color={C.white}>
                {busy ? 'Saving…' : step === TOTAL_STEPS - 1 ? 'View my dashboard' : 'Continue'}
              </T>
              {!busy ? <Icon name="arrow" size={17} color={C.white} /> : null}
            </Button>
          </View>
        </View>
      </View>
    </AuthCard>
  );
}
