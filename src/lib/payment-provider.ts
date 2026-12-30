/**
 * The provider a new checkout uses: the requested one, else the configured
 * default, else the first enabled one. Turned-off providers are never picked,
 * so a default (or an old open tab) left on one can't break checkout.
 */
export function pickPaymentProvider<T extends string>(
  enabled: readonly T[],
  ...preferred: (string | null | undefined)[]
): T | undefined {
  for (const name of preferred) {
    const match = enabled.find((provider) => provider === name);
    if (match) return match;
  }
  return enabled[0];
}

/** Of the providers with credentials, those switched on for new checkouts. */
export function enabledPaymentProviders<T extends string>(
  registered: readonly T[],
  configs: Record<string, string | undefined>
): T[] {
  return registered.filter((name) => configs[`${name}_enabled`] === 'true');
}
