/** The caller gave input we can't use (bad URL, bad recording, missing source). Upstream failures are never thrown;
 * they become statuses on the result. */
export class InputError extends Error {
  override name = 'InputError'
}
