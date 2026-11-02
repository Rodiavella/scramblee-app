let counter = 0;

/** Local-only unique id for list items that never reach the backend. */
export function generateTempId(): string {
  counter += 1;
  return `${Date.now().toString(36)}-${counter}-${Math.random().toString(36).slice(2, 8)}`;
}
