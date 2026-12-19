const CHAT_SESSION_KEY = 'aquifer_ai_chat_session_id';
const VOICE_SESSION_KEY = 'aquifer_ai_voice_session_id';

const memoryIds: Record<string, string> = {};

function createSessionId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function getPersistentId(storageKey: string, prefix: string): string {
  if (memoryIds[storageKey]) return memoryIds[storageKey];
  try {
    const existing = window.localStorage.getItem(storageKey);
    if (existing && existing.trim().length > 0) {
      memoryIds[storageKey] = existing.trim();
      return memoryIds[storageKey];
    }
    const created = createSessionId(prefix);
    window.localStorage.setItem(storageKey, created);
    memoryIds[storageKey] = created;
    return created;
  } catch {
    memoryIds[storageKey] = createSessionId(prefix);
    return memoryIds[storageKey];
  }
}

function resetPersistentId(storageKey: string, prefix: string): string {
  const created = createSessionId(prefix);
  memoryIds[storageKey] = created;
  try {
    window.localStorage.setItem(storageKey, created);
  } catch {
    // Storage unavailable; keep in-memory id
  }
  return created;
}

export function getChatSessionId(): string {
  return getPersistentId(CHAT_SESSION_KEY, 'aq-chat');
}

export function resetChatSessionId(): string {
  return resetPersistentId(CHAT_SESSION_KEY, 'aq-chat');
}

export function getVoiceSessionId(): string {
  return getPersistentId(VOICE_SESSION_KEY, 'aq-voice');
}

export function resetVoiceSessionId(): string {
  return resetPersistentId(VOICE_SESSION_KEY, 'aq-voice');
}
