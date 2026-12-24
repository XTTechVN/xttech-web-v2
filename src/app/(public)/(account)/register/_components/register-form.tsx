'use client';

import { useState } from 'react';
import { AtSign, Building2, Hash, Phone, User, UserCog } from 'lucide-react';
import { GlassAlert, GlassDone, GlassField, GlassPasswordField, GlassSubmit } from '@/components/auth-glass';
import { checkOrganizationCode, registerOrganization } from '@/actions';
import { getErrorMessage } from '@/utils/error';
import { saveLastOrg } from '@/utils/last-org';
import { isValidVnPhone, normalizeVnPhone } from '@/utils/validators';

const INVALID_PHONE_MESSAGE = 'Số điện thoại Việt Nam không hợp lệ (vd: 0912345678 hoặc +84912345678)';

// "Công ty Xuân Tiệp" -> "cong_ty_xuan_tiep": bỏ dấu, chữ thường, nối bằng _
const toOrgCode = (name: string) =>
  name
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 50);

const RegisterForm = () => {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [codeEdited, setCodeEdited] = useState(false);
  const [codeError, setCodeError] = useState('');
  const [adminFullName, setAdminFullName] = useState('');
  const [adminPhoneNumber, setAdminPhoneNumber] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminUsername, setAdminUsername] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [doneCode, setDoneCode] = useState('');

  const verifyCode = async (value: string) => {
    if (!value) return setCodeError('');
    try {
      const r = await checkOrganizationCode(value);
      setCodeError(r.available ? '' : (r.reason ?? 'Mã không dùng được'));
    } catch {
      setCodeError('');
    }
  };

  if (doneCode)
    return (
      <GlassDone onSignin={() => saveLastOrg(doneCode)}>
        Đã tạo doanh nghiệp. Mã đăng nhập của bạn là <b className="font-mono">{doneCode}</b>.
      </GlassDone>
    );

  const validatePhone = (value: string, required = true) => {
    const normalized = normalizeVnPhone(value);
    if (!normalized) {
      const msg = required ? 'Vui lòng nhập số điện thoại' : '';
      setPhoneError(msg);
      return !required;
    }
    if (!isValidVnPhone(normalized)) {
      setPhoneError(INVALID_PHONE_MESSAGE);
      return false;
    }
    setPhoneError('');
    return true;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!validatePhone(adminPhoneNumber, true)) return;
    setLoading(true);
    try {
      const org = await registerOrganization({
        name,
        code,
        adminFullName,
        adminPhoneNumber: normalizeVnPhone(adminPhoneNumber),
        adminEmail,
        adminUsername,
        adminPassword,
      });
      setDoneCode(org.code);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <GlassField
        label="Tên doanh nghiệp"
        icon={Building2}
        value={name}
        onChange={(e) => {
          setName(e.target.value);
          if (!codeEdited) setCode(toOrgCode(e.target.value));
        }}
        onBlur={() => verifyCode(code)}
        required
        autoComplete="organization"
      />
      <GlassField
        label="Mã doanh nghiệp (dùng để đăng nhập)"
        icon={Hash}
        value={code}
        onChange={(e) => {
          setCode(e.target.value.toLowerCase());
          setCodeEdited(true);
        }}
        onBlur={() => verifyCode(code)}
        error={codeError}
        required
        minLength={3}
        autoCapitalize="none"
        autoCorrect="off"
        className="font-mono"
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <GlassField
          label="Họ và tên quản trị viên"
          icon={UserCog}
          value={adminFullName}
          onChange={(e) => setAdminFullName(e.target.value)}
          required
          autoComplete="name"
        />
        <GlassField
          label="Số điện thoại"
          icon={Phone}
          type="tel"
          inputMode="tel"
          value={adminPhoneNumber}
          onChange={(e) => {
            const val = e.target.value;
            setAdminPhoneNumber(val);
            if (phoneError) validatePhone(val, true);
          }}
          onBlur={() => validatePhone(adminPhoneNumber, true)}
          error={phoneError}
          placeholder="0912 345 678"
          required
          autoComplete="tel"
        />
      </div>
      <GlassField
        label="Email"
        icon={AtSign}
        type="email"
        inputMode="email"
        value={adminEmail}
        onChange={(e) => setAdminEmail(e.target.value)}
        required
        autoComplete="email"
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <GlassField
          label="Tên đăng nhập"
          icon={User}
          value={adminUsername}
          onChange={(e) => setAdminUsername(e.target.value)}
          required
          minLength={3}
          autoCapitalize="none"
          autoComplete="username"
        />
        <GlassPasswordField
          label="Mật khẩu (tối thiểu 8 ký tự)"
          value={adminPassword}
          onChange={(e) => setAdminPassword(e.target.value)}
          required
          minLength={8}
          autoComplete="new-password"
        />
      </div>
      {error && <GlassAlert>{error}</GlassAlert>}
      <GlassSubmit loading={loading} disabled={!!codeError || !!phoneError}>
        Tạo doanh nghiệp
      </GlassSubmit>
    </form>
  );
};

export default RegisterForm;
