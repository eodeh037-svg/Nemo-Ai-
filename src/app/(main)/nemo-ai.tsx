import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native';

import { C, s } from '@/constants/design';
import { Icon } from '@/components/Icon';
import { Nemo } from '@/components/Nemo';
import { ScreenHeader } from '@/components/common';
import { Button, Input, T } from '@/components/ui';
import { useNemo } from '@/context/NemoContext';


const prompts = ['How am I doing?', 'Help me save', 'What should I track?'];

function ThinkingDots() {
  const [dots] = useState(() => [0, 1, 2].map(() => new Animated.Value(0.3)));

  useEffect(() => {
    const loops = dots.map((dot, index) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(index * 180),
          Animated.timing(dot, {
            toValue: 1,
            duration: 260,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(dot, {
            toValue: 0.3,
            duration: 260,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.delay(Math.max(0, (dots.length - index - 1) * 180)),
        ]),
      ),
    );

    loops.forEach((loop) => loop.start());
    return () => loops.forEach((loop) => loop.stop());
  }, [dots]);

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      {dots.map((dot, index) => (
        <Animated.View
          key={index}
          style={{
            width: 8,
            height: 8,
            borderRadius: 4,
            backgroundColor: C.forest,
            opacity: dot,
            transform: [
              {
                scale: dot.interpolate({
                  inputRange: [0.3, 1],
                  outputRange: [0.75, 1],
                }),
              },
            ],
          }}
        />
      ))}
    </View>
  );
}

export default function NemoAIScreen() {
  const {
    messages,
    prompt,
    setPrompt,
    send,
    thinking,
    announce,
    startVoice,
    voice,
    openModal,
    chatError,
    lastFailedText,
    retryLastMessage,
    clearChatError,
    startNewConversation,
  } = useNemo();
  const listRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  // Keep the latest exchange in view. This fires for new messages, replies,
  // history loads, and the thinking indicator so the newest content is visible.
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      listRef.current?.scrollToEnd({ animated: true });
    });
    return () => cancelAnimationFrame(id);
  }, [messages.length, thinking]);

  const newConversation = () => {
    startNewConversation();
    setPrompt('');
    announce('Started a new conversation.');
  };

  const scrollToLatest = () => {
    listRef.current?.scrollToEnd({ animated: true });
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, minHeight: 0 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <View style={{ flex: 1, minHeight: 0, gap: 12 }}>
        <ScreenHeader
          view="Nemo AI"
          action={
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              <Button variant="secondary" onPress={newConversation}>
                New chat
              </Button>
              <Button variant="secondary" onPress={() => openModal('conversation history')}>
                History
              </Button>
            </View>
          }
        />

        {/* The chat panel fills the remaining height; only the message list scrolls. */}
        <View style={[s.panel, { flex: 1, minHeight: 0, overflow: 'hidden' }]}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            borderBottomWidth: 1,
            borderBottomColor: C.line,
            backgroundColor: '#edf7ef',
            paddingHorizontal: 16,
            paddingVertical: 10,
          }}
        >
          <Nemo mood="happy" size={72} style={{ flexShrink: 0 }} animated={true} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <T display size={17} weight={800}>Nemo</T>
            <T size={14} color={C.muted}>Your Smart Financial Companion.</T>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, backgroundColor: C.white, paddingHorizontal: 10, paddingVertical: 4 }}>
            <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: '#4e9a78' }} />
            <T size={12} weight={700} color="#2b604c">LIVE</T>
          </View>
        </View>

          <ScrollView
            ref={listRef}
            style={{ flex: 1, minHeight: 0 }}
            contentContainerStyle={{ padding: 16, gap: 12, flexGrow: 1, justifyContent: messages.length ? 'flex-start' : 'center' }}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
            nestedScrollEnabled
            onContentSizeChange={scrollToLatest}
            showsVerticalScrollIndicator
          >
          {messages.length === 0 ? (
            <View style={{ alignItems: 'center', gap: 10, paddingVertical: 12 }}>
              <Nemo mood="helping" size={170} animated={true} />
              <T display size={21} weight={800} textAlign="center">Hi, I’m Nemo.</T>
              <T size={14} color={C.muted} textAlign="center" style={{ maxWidth: 420 }}>
                Ask me about your spending, savings, or goals. I use your saved profile for context — and I never change your numbers.
              </T>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 6 }}>
                {prompts.map((item) => (
                  <Pressable
                    key={item}
                    accessibilityRole="button"
                    onPress={() => void send(item)}
                    disabled={thinking}
                    style={({ hovered }: any) => [
                      { borderRadius: 999, borderWidth: 1, borderColor: '#cfe2d5', backgroundColor: C.white, paddingHorizontal: 12, paddingVertical: 8 },
                      hovered && { backgroundColor: C.mint },
                      thinking && { opacity: 0.6 },
                    ]}
                  >
                    <T size={14} weight={700} color={C.forest}>{item}</T>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}

          {messages.map((message, index) => {
            const failed = message.status === 'failed';
            return (
              <View
                key={message.id ?? `${index}-${message.text}`}
                style={{
                  alignSelf: message.by === 'you' ? 'flex-end' : 'flex-start',
                  maxWidth: '86%',
                  borderRadius: 16,
                  borderBottomLeftRadius: message.by === 'you' ? 16 : 4,
                  borderBottomRightRadius: message.by === 'you' ? 4 : 16,
                  borderWidth: failed ? 1 : 0,
                  borderColor: C.danger,
                  backgroundColor: failed ? '#fff2ef' : message.by === 'you' ? C.forest : '#edf5ef',
                  paddingHorizontal: 14,
                  paddingVertical: 10,
                  gap: 4,
                }}
              >
                <T size={14} color={failed ? C.danger : message.by === 'you' ? C.white : C.ink}>
                  {message.text}
                </T>
                {failed ? (
                  <T size={12} color={C.danger}>Not sent</T>
                ) : null}
              </View>
            );
          })}

          {thinking ? (
            <View
              accessibilityRole="status"
              accessibilityLabel="Nemo is thinking"
              style={{
                alignSelf: 'flex-start',
                maxWidth: '92%',
                flexDirection: 'row',
                alignItems: 'flex-end',
                gap: 8,
              }}
            >
              <Nemo mood="thinking" size={88} style={{ flexShrink: 0 }} animated />
              <View style={{ marginBottom: 10, gap: 4, flexShrink: 1 }}>
                {/* Small thought-bubble tail */}
                <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 4, marginLeft: 8 }}>
                  <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#cfe2d5' }} />
                  <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: '#dceee4', marginBottom: 2 }} />
                </View>
                <View
                  style={{
                    borderRadius: 18,
                    borderBottomLeftRadius: 6,
                    borderWidth: 1,
                    borderColor: '#cfe2d5',
                    backgroundColor: '#f4faf6',
                    paddingHorizontal: 16,
                    paddingVertical: 12,
                    gap: 8,
                    minWidth: 132,
                  }}
                >
                  <T size={12} weight={700} color="#5e7c70">
                    Nemo is thinking
                  </T>
                  <ThinkingDots />
                </View>
              </View>
            </View>
          ) : null}
          </ScrollView>

          {chatError ? (
          <View
            accessibilityRole="alert"
            style={{
              borderTopWidth: 1,
              borderTopColor: '#f0c9c1',
              backgroundColor: '#fff2ef',
              paddingHorizontal: 12,
              paddingVertical: 10,
              gap: 8,
            }}
          >
            <T size={14} color={C.danger}>{chatError}</T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {lastFailedText ? <Button onPress={retryLastMessage}>Try again</Button> : null}
              <Button variant="secondary" onPress={clearChatError}>Dismiss</Button>
            </View>
          </View>
        ) : null}

        <View style={{ borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.white, padding: 12, gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Input
              value={prompt}
              onChangeText={setPrompt}
              placeholder="Ask Nemo about your money…"
              accessibilityLabel="Message Nemo"
              onSubmitEditing={() => void send(prompt)}
              returnKeyType="send"
              style={{ flex: 1 }}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={voice ? 'Stop voice input' : 'Use voice input'}
              onPress={() => startVoice(setPrompt)}
              style={({ pressed }: any) => [
                {
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: C.line,
                  backgroundColor: voice ? C.mint : C.white,
                  alignItems: 'center',
                  justifyContent: 'center',
                },
                pressed && { opacity: 0.7 },
              ]}
            >
              <Icon name="mic" size={18} color={C.forest} />
            </Pressable>
            <Button
              accessibilityLabel="Send message"
              disabled={!prompt.trim() || thinking}
              onPress={() => void send(prompt)}
              style={{ minWidth: 48, paddingHorizontal: 12 }}
            >
              <Icon name="send" size={18} color={C.white} />
            </Button>
          </View>
          <T size={14} color={C.muted}>
            Nemo uses your saved profile for context. Chat is read-only — your money data stays unchanged.
          </T>
        </View>
      </View>
      </View>
    </KeyboardAvoidingView>
  );
}
