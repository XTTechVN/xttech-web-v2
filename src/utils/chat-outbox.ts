/**
 * Hàng gửi tin có tệp, chạy nền độc lập với React: bấm Gửi là ô soạn trống ngay, tin hiện ở trạng thái chờ.
 * - Mã hóa + tải lên tối đa 2 tệp cùng lúc; tệp nặng chạy một mình để không tràn bộ nhớ.
 * - Tin của một cuộc trò chuyện được tạo đúng thứ tự đã chọn; tin lỗi không chặn tin sau, gửi lại thì xuống cuối.
 * Chỉ nằm trong bộ nhớ: tải lại trang là mất.
 */
export type OutboxState = 'waiting' | 'uploading' | 'sending' | 'error';
export type OutboxKind = 'image' | 'video' | 'file' | 'text';

export interface OutboxItem {
  localId: number;
  conversationId: number;
  kind: OutboxKind;
  state: OutboxState;
  error: string;
  /** false: không đọc được tệp từ máy, chỉ bỏ được */
  retryable: boolean;
  /** Tên tệp, hoặc nội dung chữ để hiện ở bong bóng chờ */
  label: string;
  previewUrl: string | null;
  /** Có sau khi tải xong; dùng để nhận ra tin thật đã về */
  attachmentId: number | null;
  /** Mã tin mới nhất của cuộc trò chuyện ngay trước lần tạo tin đầu tiên; tin của mình có mã lớn hơn và cùng chữ chính là tin này */
  sentAfter: number | null;
}

export interface OutboxUpload {
  attachmentId: number;
  /** Nội dung tin (chưa mã hóa), gồm tên, loại và khóa của tệp */
  text: string;
}

export type OutboxInput<M> = { conversationId: number; label: string; onSent?: (message: M) => void } & (
  | { kind: 'text'; body: () => Promise<string> }
  | { kind: Exclude<OutboxKind, 'text'>; ready: Promise<File>; previewUrl: string | null; upload: (file: File, options: UploadOptions) => Promise<OutboxUpload> }
);

export interface UploadOptions {
  signal: AbortSignal;
  onProgress: (percent: number) => void;
}

export interface OutboxDeps<M> {
  /** Mã hóa bằng khóa hiện hành của cuộc trò chuyện, tạo tin và đưa vào khung chat */
  post: (conversationId: number, text: string, attachmentId: number | null) => Promise<M>;
  /** Lần gửi trước lỗi nhưng máy chủ có thể đã nhận: tìm tin mang tệp này */
  findSent: (conversationId: number, attachmentId: number) => Promise<M | null>;
  /** Máy chủ không nhận tệp đã tải nữa (đã bị dọn): lần sau phải tải lại */
  isAttachmentRejected: (error: unknown) => boolean;
  errorText: (error: unknown, kind: OutboxKind) => string;
  /** Mã tin mới nhất đang biết của cuộc trò chuyện */
  lastMessageId: (conversationId: number) => number;
  onChange: (items: OutboxItem[]) => void;
  /** Tách khỏi `onChange` để mỗi nhịp tải lên không vẽ lại cả khung chat */
  onProgress: (localId: number, percent: number) => void;
  /** Quá thời gian này mà chưa tạo được tin thì báo lỗi, không để kẹt các tin sau */
  postTimeoutMs?: number;
}

const MAX_PARALLEL = 2;
const HEAVY_BYTES = 20 * 1024 * 1024;
/** Giữ bong bóng chờ thêm một nhịp để tin thật kịp vẽ (nơi vẽ tự ẩn bản trùng) */
const LINGER_MS = 120;

const withTimeout = <T>(work: Promise<T>, ms: number): Promise<T> => {
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('timeout')), ms);
  });
  return Promise.race([work, timeout]).finally(() => clearTimeout(timer));
};

interface Job<M> {
  item: OutboxItem;
  input: OutboxInput<M>;
  file: File | null;
  uploaded: OutboxUpload | null;
  controller: AbortController | null;
  posted: boolean;
  done: boolean;
}

export function createOutbox<M>(deps: OutboxDeps<M>) {
  let jobs: Job<M>[] = [];
  let nextId = 1;
  const postTimeoutMs = deps.postTimeoutMs ?? 30_000;
  const posting = new Set<number>();

  const emit = () => deps.onChange(jobs.map((j) => j.item));
  const patch = (job: Job<M>, data: Partial<OutboxItem>) => {
    job.item = { ...job.item, ...data };
    if (jobs.includes(job)) emit();
  };
  const revoke = (job: Job<M>) => {
    if (job.item.previewUrl?.startsWith('blob:')) URL.revokeObjectURL(job.item.previewUrl);
  };
  const detach = (job: Job<M>) => {
    if (!jobs.includes(job)) return;
    jobs = jobs.filter((j) => j !== job);
    job.controller?.abort();
    revoke(job);
    emit();
  };
  const fail = (job: Job<M>, error: unknown) => patch(job, { state: 'error', error: deps.errorText(error, job.item.kind) });

  const upload = async (job: Job<M>, file: File) => {
    if (job.input.kind === 'text') return;
    const controller = new AbortController();
    job.controller = controller;
    deps.onProgress(job.item.localId, 0);
    patch(job, { state: 'uploading' });
    try {
      const uploaded = await job.input.upload(file, { signal: controller.signal, onProgress: (percent) => !controller.signal.aborted && deps.onProgress(job.item.localId, percent) });
      if (controller.signal.aborted) return;
      job.uploaded = uploaded;
      deps.onProgress(job.item.localId, 100);
      patch(job, { state: 'waiting', attachmentId: uploaded.attachmentId });
    } catch (error) {
      if (!controller.signal.aborted) fail(job, error);
    } finally {
      job.controller = null;
      pump();
    }
  };

  const finish = (job: Job<M>, message: M) => {
    if (job.done) return;
    job.done = true;
    setTimeout(() => detach(job), LINGER_MS);
    job.input.onSent?.(message);
  };

  const post = async (job: Job<M>) => {
    const { conversationId } = job.item;
    const attachmentId = job.uploaded?.attachmentId ?? null;
    const postedBefore = job.posted;
    const findSent = async () => (postedBefore && attachmentId !== null ? withTimeout(deps.findSent(conversationId, attachmentId), postTimeoutMs) : null);
    posting.add(conversationId);
    patch(job, { state: 'sending' });
    try {
      let message = await findSent();
      if (!message) {
        const text = job.uploaded ? job.uploaded.text : job.input.kind === 'text' ? await job.input.body() : '';
        if (!jobs.includes(job)) return; // đã đăng xuất hoặc khóa chat trong lúc chờ
        if (!job.posted) patch(job, { sentAfter: deps.lastMessageId(conversationId) });
        job.posted = true;
        message = await withTimeout(deps.post(conversationId, text, attachmentId), postTimeoutMs);
      }
      finish(job, message);
    } catch (error) {
      if (job.done) return;
      if (deps.isAttachmentRejected(error)) {
        // Lần gửi trước có thể vừa tới nơi: tìm lại lần nữa trước khi coi là tệp đã bị dọn
        const late = await findSent().catch(() => null);
        if (late) return finish(job, late);
        job.uploaded = null;
        job.posted = false;
        patch(job, { attachmentId: null });
      }
      fail(job, error);
    } finally {
      posting.delete(conversationId);
      pump();
    }
  };

  const pump = () => {
    const live = jobs.filter((j) => !j.done && j.item.state !== 'error');
    let active = live.filter((j) => j.controller);
    for (const job of live) {
      if (!job.file || job.uploaded || job.controller) continue;
      const heavy = job.file.size > HEAVY_BYTES;
      // Tệp nặng đợi hết việc đang chạy và không cho tệp sau chen lên trước nó
      if (active.length >= MAX_PARALLEL || (heavy && active.length > 0) || active.some((j) => (j.file?.size ?? 0) > HEAVY_BYTES)) break;
      void upload(job, job.file);
      active = [...active, job];
    }
    const seen = new Set<number>();
    for (const job of live) {
      const { conversationId } = job.item;
      if (seen.has(conversationId)) continue;
      seen.add(conversationId);
      if (!posting.has(conversationId) && (job.uploaded || job.input.kind === 'text')) void post(job);
    }
  };

  const enqueue = (inputs: OutboxInput<M>[]) => {
    const added = inputs.map<Job<M>>((input) => ({
      input,
      file: null,
      uploaded: null,
      controller: null,
      posted: false,
      done: false,
      item: {
        localId: nextId++,
        conversationId: input.conversationId,
        kind: input.kind,
        state: 'waiting',
        error: '',
        retryable: true,
        label: input.label,
        previewUrl: input.kind === 'text' ? null : input.previewUrl,
        attachmentId: null,
        sentAfter: null,
      },
    }));
    jobs = [...jobs, ...added];
    emit();
    for (const job of added) {
      if (job.input.kind === 'text') continue;
      job.input.ready.then(
        (file) => {
          if (!jobs.includes(job)) return;
          job.file = file;
          // Mới chỉ có ảnh thu nhỏ của thư viện máy: đọc xong thì hiện ảnh rõ
          if (job.item.kind !== 'file' && !job.item.previewUrl?.startsWith('blob:')) patch(job, { previewUrl: URL.createObjectURL(file) });
          pump();
        },
        (error: unknown) => {
          patch(job, { state: 'error', retryable: false, error: error instanceof Error ? error.message : 'Không đọc được tệp.' });
          pump();
        },
      );
    }
    pump();
  };

  /** Hủy hoặc bỏ một tin; đang tạo tin trên máy chủ thì không hủy được nữa */
  const remove = (localId: number) => {
    const job = jobs.find((j) => j.item.localId === localId);
    if (!job || job.item.state === 'sending') return;
    detach(job);
    pump();
  };

  /** Tin thật đã về (WebSocket) dù phản hồi bị lỗi: coi như gửi xong */
  const confirm = (localId: number, message: M) => {
    const job = jobs.find((j) => j.item.localId === localId);
    if (!job || (job.item.state !== 'error' && job.item.state !== 'waiting')) return;
    finish(job, message);
    pump();
  };

  const retry = (localId: number) => {
    const job = jobs.find((j) => j.item.localId === localId);
    if (!job || job.done || job.item.state !== 'error' || !job.item.retryable) return;
    jobs = [...jobs.filter((j) => j !== job), job];
    patch(job, { state: 'waiting', error: '' });
    pump();
  };

  const clear = () => {
    const old = jobs;
    jobs = [];
    old.forEach((job) => {
      job.controller?.abort();
      revoke(job);
    });
    if (old.length) emit();
  };

  return { enqueue, remove, retry, confirm, clear };
}
