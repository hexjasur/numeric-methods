export type Translate = (key: string, params?: Record<string, string | number>) => string;

/** Problem in the entered data. Carries a dictionary key, so the UI shows it in any language. */
export class InputError extends Error {
  constructor(
    readonly key: string,
    readonly params: Record<string, string | number> = {},
  ) {
    super(key);
    this.name = 'InputError';
  }
}

/** Text for a caught error; anything unexpected gets the translated `fallbackKey`. */
export function describeError(cause: unknown, t: Translate, fallbackKey: string): string {
  return cause instanceof InputError ? t(cause.key, cause.params) : t(fallbackKey);
}
