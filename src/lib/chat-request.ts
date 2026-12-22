import { z } from 'zod';

import type { UIMessage } from 'ai';

export const MAX_HISTORY = 20;
export const MAX_CHAT_BODY_CHARS = 200_000;
export const MAX_USER_MESSAGE_CHARS = 2_000;

// Text only. A file part would make this server download whatever address the visitor put in it.
const userPartSchema = z.object({ type: z.literal('text'), text: z.string() });
const assistantPartSchema = z.looseObject({ type: z.string(), text: z.string().optional() });

/** The parts our chat sends back: its own text and tool results. */
function isAssistantPart(type: string): boolean {
  return type === 'text' || type === 'step-start' || type === 'dynamic-tool' || type.startsWith('tool-');
}

const chatRequestSchema = z.object({
  // No "system" role: only the server may give the assistant its rules.
  messages: z.array(z.discriminatedUnion('role', [
    z.object({ id: z.string(), role: z.literal('user'), parts: z.array(userPartSchema) }),
    z.object({
      id: z.string(),
      role: z.literal('assistant'),
      parts: z.array(assistantPartSchema).transform((parts) => parts.filter((part) => isAssistantPart(part.type))),
    }),
  ])).min(1),
  currentUrl: z.string().max(200).regex(/^\/[\w\-/.%]*$/).catch('/'),
  cartItems: z.array(z.object({
    slug: z.string(),
    quantity: z.number().int().positive(),
  })).max(100).catch([]),
});

export interface ChatRequest {
  messages: UIMessage[];
  currentUrl: string;
  cartItems: Array<{ slug: string; quantity: number }>;
}

export function parseChatRequest(raw: string): ChatRequest | null {
  if (raw.length > MAX_CHAT_BODY_CHARS) {
    return null;
  }

  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return null;
  }

  const parsed = chatRequestSchema.safeParse(json);
  if (!parsed.success) {
    return null;
  }

  const { messages, currentUrl, cartItems } = parsed.data;
  const isTooLong = messages.some((message) =>
    message.role === 'user' &&
    message.parts.reduce((sum, part) => sum + (part.text?.length ?? 0), 0) > MAX_USER_MESSAGE_CHARS
  );
  if (isTooLong) {
    return null;
  }

  // Keep recent history only, and start it on a user turn.
  const recent = messages.slice(-MAX_HISTORY);
  const firstUser = recent.findIndex((message) => message.role === 'user');
  if (firstUser === -1) {
    return null;
  }

  return { messages: recent.slice(firstUser) as UIMessage[], currentUrl, cartItems };
}
