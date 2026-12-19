// Worker pdf.js đóng gói cùng ứng dụng (không phụ thuộc CDN, chạy ổn trên mạng di động); dùng chung cho mọi nơi đọc PDF
export const PDF_WORKER_SRC = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();
