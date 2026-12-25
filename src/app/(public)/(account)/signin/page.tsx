import { GlassSection } from '@/components/auth-glass';
import LoginForm from './_components/login-form';

const Signin = () => (
  <GlassSection title="Đăng nhập" subtitle="Chào mừng trở lại, đăng nhập để tiếp tục.">
    <LoginForm />
  </GlassSection>
);

export default Signin;
