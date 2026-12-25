/** What a promise brings, or undefined if that takes longer than `ms`. A request can hang for ever, so nothing that moves waits without a limit. */
export async function within<T>(ms: number, promise: Promise<T>): Promise<T | undefined> {
  let timer = 0;
  const late = new Promise<undefined>((giveUp) => (timer = window.setTimeout(() => giveUp(undefined), ms)));
  try {
    return await Promise.race([promise, late]);
  } finally {
    clearTimeout(timer);
  }
}
