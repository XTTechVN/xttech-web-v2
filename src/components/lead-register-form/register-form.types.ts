export interface CountdownSnapshot {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  progress: number;
}

export interface RegisterInlineFormProps {
  onBack: () => void;
  variant?: 'inline' | 'modal' | 'compact';
  isOpen?: boolean;
  /** Gọi khi đã tạo xong tài khoản. */
  onSuccess?: () => void;
  /** Báo khi form đang gửi hoặc đang hiện tài khoản vừa tạo. */
  onLockChange?: (locked: boolean) => void;
}

export type HeroRegisterInlineFormProps = RegisterInlineFormProps;
