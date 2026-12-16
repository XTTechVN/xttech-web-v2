interface ConcurrencyOptions {
  /** Trả true thì không gọi thêm mục mới; các mục chưa gọi nhận kết quả `rejected` */
  shouldStop?: () => boolean;
  /** Gọi sau mỗi mục xong (thành công hoặc lỗi) */
  onProgress?: (done: number, total: number) => void;
}

/** Chạy `worker` cho từng mục, tối đa `limit` mục cùng lúc; kết quả giữ đúng thứ tự của `items` */
export async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<R>,
  { shouldStop, onProgress }: ConcurrencyOptions = {},
): Promise<PromiseSettledResult<R>[]> {
  const results: PromiseSettledResult<R>[] = items.map(() => ({ status: 'rejected', reason: new Error('Đã hủy') }));
  let next = 0;
  let done = 0;

  const run = async () => {
    while (next < items.length && !shouldStop?.()) {
      const index = next++;
      try {
        results[index] = { status: 'fulfilled', value: await worker(items[index]) };
      } catch (reason) {
        results[index] = { status: 'rejected', reason };
      }
      onProgress?.(++done, items.length);
    }
  };

  await Promise.all(Array.from({ length: Math.min(Math.max(1, limit), items.length) }, run));
  return results;
}
