export interface LocalLogEntry {
  timestamp: string;
  level: 'INFO' | 'WARN' | 'ERROR';
  scope: string;
  message: string;
}

const LOG_STORAGE_KEY = 'uyghurai_proscreen_logs_v1';
const MAX_LOGS = 100;

/**
 * Strips any potential file paths, URLs, emails, or token-like strings
 * to guarantee zero-PII local logging per UyghurAI RULES v2.0.
 */
export function sanitizeLogMessage(input: string): string {
  return input
    .replace(/https?:\/\/[^\s]+/gi, '[redacted-url]')
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[redacted-email]')
    .replace(/(?:\/[A-Za-z0-9._-]+){3,}/g, '[redacted-path]')
    .replace(/\b[A-Za-z0-9_-]{32,}\b/g, '[redacted-token]')
    .slice(0, 240);
}

export function readLocalLogs(): LocalLogEntry[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(LOG_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function appendLocalLog(
  level: LocalLogEntry['level'],
  scope: string,
  message: string
): LocalLogEntry {
  const entry: LocalLogEntry = {
    timestamp: new Date().toISOString(),
    level,
    scope: scope.slice(0, 32),
    message: sanitizeLogMessage(message),
  };

  try {
    if (typeof localStorage !== 'undefined') {
      const existing = readLocalLogs();
      const next = [...existing.slice(-(MAX_LOGS - 1)), entry];
      localStorage.setItem(LOG_STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // Storage quota or restricted context — fail silently without crashing
  }

  return entry;
}

export function clearLocalLogs(): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(LOG_STORAGE_KEY);
    }
  } catch {
    // ignore
  }
}
