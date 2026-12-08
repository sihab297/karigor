// typed text is matched as plain text, never as a pattern
export function plainText(text: string) {
  return new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
}
