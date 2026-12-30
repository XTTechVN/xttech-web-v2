// Manifest riêng cho từng phòng khách: lối tắt ở màn hình chính mở đúng phòng, không phải trang chủ của app
export async function GET(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const path = `/g/${encodeURIComponent(code)}`;
  // iPhone: app trên màn hình chính có kho lưu riêng, mất phiên của khách -> để lối tắt mở bằng Safari
  const ios = /iPhone|iPad|iPod/.test(request.headers.get('user-agent') ?? '');
  return Response.json(
    {
      id: path,
      name: 'Phòng chat XTTECH',
      short_name: 'Phòng chat',
      start_url: path,
      scope: path,
      lang: 'vi',
      display: ios ? 'browser' : 'standalone',
      background_color: '#ffffff',
      theme_color: '#045863',
      icons: [
        { src: '/favicon/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' },
        { src: '/favicon/android-chrome-512x512.png', sizes: '512x512', type: 'image/png' },
      ],
    },
    { headers: { 'Content-Type': 'application/manifest+json' } },
  );
}
