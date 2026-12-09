/// <reference types="@capacitor/push-notifications" />
import type { CapacitorConfig } from '@capacitor/cli';
import { loadEnvConfig } from '@next/env';

// Tự động nạp các biến môi trường từ .env, .env.local theo đúng chuẩn Next.js
loadEnvConfig(process.cwd());

const rawUrl =
  process.env.CAPACITOR_SERVER_URL ||
  process.env.NEXT_PUBLIC_APP_URL ||
  'https://xttech.vn';

// Đảm bảo mở app là tải thẳng vào Dashboard, không qua Landing Page
const cleanUrl = rawUrl.replace(/\/+$/, '');
const serverUrl = cleanUrl.endsWith('/app/dashboard')
  ? cleanUrl
  : `${cleanUrl}/app/dashboard`;

// Capacitor coi mọi điều hướng top-level KHÔNG bắt đầu bằng serverUrl (/app/dashboard) là link ngoài:
// huỷ điều hướng và mở Safari (vd: redirect sang /login, /app/projects...). Cần cho phép cả domain.
const serverHost = new URL(serverUrl).hostname;

const config: CapacitorConfig = {
  appId: 'com.xttech.app2',
  appName: 'XTTech',
  webDir: 'public',
  server: {
    url: serverUrl,
    cleartext: true,
    errorPath: 'offline.html',
    allowNavigation: [serverHost, `*.${serverHost}`],
  },
  ios: {
    // Mặc định 'never': WebView phủ kín màn hình, header chui xuống dưới tai thỏ/Dynamic Island (thanh trạng thái đang ẩn
    // nên không có gì đệm). 'always': nội dung bắt đầu dưới vùng an toàn, mọi màn hình/drawer/modal đều được lợi một lần.
    contentInset: 'always',
    // Màu vùng lề (tai thỏ, thanh Home) khớp nền trắng của app; mặc định theo Dark Mode sẽ thành đen
    backgroundColor: '#ffffff',
  },
  plugins: {
    PushNotifications: {
      // Đang mở app thì không hiện banner/âm báo: tin tới đã có WebSocket cập nhật ngay trong khung chat
      presentationOptions: [],
    },
  },
};


export default config;
