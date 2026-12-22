import type { ChatLinkPreview } from '@/types';

const URL_RE = /\b(?:https?:\/\/|www\.)[^\s<>"']+/gi;
const IMAGE_PREFIX = 'data:image/jpeg;base64,';
const IMAGE_MAX_CHARS = 24000;
const IMAGE_MAX_WIDTH = 480;

/** Bỏ dấu câu dính cuối link ("xem abc.com/x." hay "(http://…)") */
const trimUrl = (raw: string): string => {
  let url = raw.replace(/[.,;:!?…\]}]+$/, '');
  while (url.endsWith(')') && url.split('(').length < url.split(')').length) url = url.slice(0, -1).replace(/[.,;:!?…]+$/, '');
  return url;
};

export const hrefOf = (url: string): string => (/^www\./i.test(url) ? `https://${url}` : url);

export const hostOf = (url: string): string => {
  try {
    return new URL(hrefOf(url)).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};

/** Cắt chuỗi thành đoạn chữ và đoạn link, theo đúng thứ tự */
export const splitLinks = (text: string): { text: string; url?: boolean }[] => {
  const parts: { text: string; url?: boolean }[] = [];
  let last = 0;
  for (const match of text.matchAll(URL_RE)) {
    const url = trimUrl(match[0]);
    if (url.length <= (url.toLowerCase().startsWith('www.') ? 4 : 8)) continue;
    if (match.index > last) parts.push({ text: text.slice(last, match.index) });
    parts.push({ text: url, url: true });
    last = match.index + url.length;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts;
};

export const firstUrl = (text: string): string | null => splitLinks(text).find((p) => p.url)?.text ?? null;

/** Thẻ nhận từ người khác: link của thẻ phải nằm trong nội dung tin (không cho thẻ dẫn đi nơi khác), ảnh chỉ nhận data URL nhỏ */
export const previewOf = (value: unknown, text: string): ChatLinkPreview | undefined => {
  const v = value as ChatLinkPreview;
  if (!v || typeof v !== 'object' || typeof v.url !== 'string' || typeof v.title !== 'string' || !v.title) return undefined;
  if (!splitLinks(text).some((p) => p.url && p.text === v.url)) return undefined;
  const image = typeof v.image === 'string' && v.image.startsWith(IMAGE_PREFIX) && v.image.length <= IMAGE_MAX_CHARS ? v.image : undefined;
  return {
    url: v.url,
    title: v.title.slice(0, 200),
    ...(typeof v.description === 'string' && v.description ? { description: v.description.slice(0, 300) } : {}),
    ...(image ? { image, wide: v.wide === true } : {}),
  };
};

/** Thu ảnh og:image thành JPEG đủ nhỏ để nằm trong tin đã mã hóa; ảnh hỏng hoặc quá bé thì bỏ */
export const shrinkPreviewImage = (source: string): Promise<{ image: string; wide: boolean } | null> =>
  new Promise((resolve) => {
    const img = new Image();
    img.onerror = () => resolve(null);
    img.onload = () => {
      const { naturalWidth: w, naturalHeight: h } = img;
      if (w < 60 || h < 60) return resolve(null);
      // Ảnh ngang đủ lớn hiện to phía trên như Facebook; logo, ảnh vuông hiện ô nhỏ bên trái
      const wide = w >= 300 && w >= h * 1.3;
      const scale = Math.min(1, (wide ? IMAGE_MAX_WIDTH : 160) / w, (wide ? 320 : 160) / h);
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(w * scale));
      canvas.height = Math.max(1, Math.round(h * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) return resolve(null);
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.75, 0.6, 0.45, 0.3]) {
        const image = canvas.toDataURL('image/jpeg', quality);
        if (image.length <= IMAGE_MAX_CHARS) return resolve({ image, wide });
      }
      resolve(null);
    };
    img.src = source;
  });
