export type ClassValue = string | false | null | undefined;

/** Une clases condicionales descartando valores falsy. */
export function cn(...parts: ClassValue[]): string {
  return parts.filter(Boolean).join(' ');
}
