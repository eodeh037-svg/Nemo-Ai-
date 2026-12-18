import { z } from 'zod';

import { env } from '../../config/env.js';
import { ApiError } from '../../utils/ApiError.js';

const GROQ_CHAT_COMPLETIONS_URL = 'https://api.groq.com/openai/v1/chat/completions';
const MAX_REPLY_LENGTH = 12_000;

const groqResponseSchema = z.object({
  choices: z
    .array(
      z.object({
        message: z.object({
          content: z.string().min(1),
        }),
      }),
    )
    .min(1),
});

export type ChatTurn = {
  role: 'user' | 'assistant';
  content: string;
};

const assertConfigured = () => {
  if (env.AI_PROVIDER !== 'groq' || !env.GROQ_API_KEY) {
    // Intentionally generic: never include the key or provider response details.
    throw new ApiError(503, 'AI chat is not configured on the server.');
  }
};

export async function askGroq(
  systemPrompt: string,
  history: ChatTurn[],
  userMessage: string,
): Promise<string> {
  assertConfigured();

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), env.AI_REQUEST_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(GROQ_CHAT_COMPLETIONS_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: env.GROQ_MODEL,
        messages: [
          { role: 'system', content: systemPrompt },
          ...history.map((turn) => ({ role: turn.role, content: turn.content })),
          { role: 'user', content: userMessage },
        ],
        temperature: 0.7,
        max_completion_tokens: 800,
        stream: false,
      }),
      signal: controller.signal,
    });
  } catch {
    if (controller.signal.aborted) {
      throw new ApiError(504, 'The AI provider took too long to respond. Please try again.');
    }
    throw new ApiError(502, 'Unable to reach the AI provider. Please try again.');
  } finally {
    clearTimeout(timer);
  }

  if (response.status === 429) {
    throw new ApiError(429, 'The AI provider is rate limiting requests. Please try again shortly.');
  }

  if (!response.ok) {
    if (response.status >= 500) {
      throw new ApiError(502, 'The AI provider is temporarily unavailable. Please try again.');
    }
    throw new ApiError(502, 'The AI provider rejected the request. Please try again.');
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new ApiError(502, 'The AI provider returned an invalid response.');
  }

  const parsed = groqResponseSchema.safeParse(payload);
  if (!parsed.success) {
    throw new ApiError(502, 'The AI provider returned an invalid response.');
  }

  let content = parsed.data.choices[0].message.content.trim();
  if (!content) {
    throw new ApiError(502, 'The AI provider returned an empty response.');
  }

  // Asterisks preserved in user messages for formatting

  if (!content) {
    throw new ApiError(502, 'The AI provider returned an empty response.');
  }

  return content.slice(0, MAX_REPLY_LENGTH);
}
