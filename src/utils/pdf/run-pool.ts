// Chạy `task` cho từng phần tử với tối đa `concurrency` việc cùng lúc. Task ném lỗi thì hủy các việc còn bay (qua signal con) và ném lỗi đầu tiên
export async function runPool<T>(
  items: readonly T[],
  concurrency: number,
  task: (item: T, signal: AbortSignal) => Promise<void>,
  signal: AbortSignal,
): Promise<void> {
  const inner = new AbortController();
  const forwardAbort = () => inner.abort(signal.reason);
  signal.addEventListener('abort', forwardAbort);
  if (signal.aborted) inner.abort(signal.reason);
  let failure: { error: unknown } | undefined;
  let next = 0;
  const worker = async () => {
    while (next < items.length && !inner.signal.aborted) {
      try {
        await task(items[next++], inner.signal);
      } catch (error) {
        failure ??= { error };
        inner.abort(error);
      }
    }
  };
  try {
    await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, worker));
  } finally {
    signal.removeEventListener('abort', forwardAbort);
  }
  if (signal.aborted) throw signal.reason;
  if (failure) throw failure.error;
}
