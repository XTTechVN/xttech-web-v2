'use client';

import { useEffect, useRef, useState } from 'react';
import { checkOrganizationCode, registerOrganization } from '@/actions';
import type {
  CreatedAccount,
  OrganizationRegisterErrors,
  OrganizationRegisterExtra,
  OrganizationRegisterValues,
} from '@/types';
import { getRegisterFieldError, toOrgCode } from '@/utils/organization-register';
import { normalizeVnPhone } from '@/utils/validators';

const INITIAL_VALUES: OrganizationRegisterValues = {
  name: '',
  code: '',
  adminFullName: '',
  adminPhoneNumber: '',
  adminEmail: '',
  adminUsername: '',
  adminPassword: '',
};

const PAGE_URL_MAX_LENGTH = 500;

// Ô báo lỗi ngay khi nhập; các ô khác chờ rời ô hoặc gửi
const LIVE_VALIDATED_FIELDS: (keyof OrganizationRegisterValues)[] = ['adminFullName', 'adminEmail'];

// Số form đang được điền hoặc đang hiện tài khoản vừa tạo: popup tự mở phải nhường
let engagedForms = 0;
export const isOrganizationRegistrationEngaged = () => engagedForms > 0;

/** State, kiểm tra và gửi đăng ký doanh nghiệp. Mật khẩu chỉ nằm trong state. */
export function useOrganizationRegister() {
  const [values, setValues] = useState<OrganizationRegisterValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<OrganizationRegisterErrors>({});
  const [codeEdited, setCodeEdited] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdAccount, setCreatedAccount] = useState<CreatedAccount | null>(null);
  const latestCodeRef = useRef('');

  const isEngaged = createdAccount !== null || Object.values(values).some(Boolean);

  useEffect(() => {
    if (!isEngaged) return;
    engagedForms += 1;
    return () => {
      engagedForms -= 1;
    };
  }, [isEngaged]);

  const setField = (field: keyof OrganizationRegisterValues, value: string) => {
    const patch: Partial<OrganizationRegisterValues> = { [field]: field === 'code' ? value.toLowerCase() : value };
    if (field === 'code') setCodeEdited(true);
    if (field === 'name' && !codeEdited) patch.code = toOrgCode(value);
    if (patch.code !== undefined) latestCodeRef.current = patch.code;
    setValues((prev) => ({ ...prev, ...patch }));
    const liveError = LIVE_VALIDATED_FIELDS.includes(field) ? getRegisterFieldError(field, value) : '';
    setErrors((prev) => ({
      ...prev,
      [field]: liveError || undefined,
      ...(patch.code !== undefined ? { code: undefined } : {}),
    }));
  };

  const validateField = (field: keyof OrganizationRegisterValues) => {
    const message = getRegisterFieldError(field, values[field]);
    setErrors((prev) => ({ ...prev, [field]: message || undefined }));
  };

  /** Kiểm mã trùng; lỗi mạng thì bỏ qua, backend vẫn chặn khi gửi. */
  const verifyCode = async () => {
    const code = values.code;
    latestCodeRef.current = code;
    if (!code) return;
    try {
      const result = await checkOrganizationCode(code);
      if (latestCodeRef.current !== code) return;
      setErrors((prev) => ({
        ...prev,
        code: result.available ? undefined : (result.reason ?? 'Mã không dùng được'),
      }));
    } catch {
      // không chặn người dùng khi không kiểm được
    }
  };

  /** Trả false khi dữ liệu chưa hợp lệ; lỗi API được ném ra cho form hiển thị. */
  const submit = async (extra?: OrganizationRegisterExtra): Promise<boolean> => {
    const nextErrors: OrganizationRegisterErrors = {};
    (Object.keys(values) as (keyof OrganizationRegisterValues)[]).forEach((field) => {
      const message = getRegisterFieldError(field, values[field]);
      if (message) nextErrors[field] = message;
    });
    // Giữ lỗi mã trùng do lần kiểm trước báo
    if (!nextErrors.code && errors.code) nextErrors.code = errors.code;
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return false;

    const username = values.adminUsername.trim();
    const password = values.adminPassword;
    setIsSubmitting(true);
    try {
      const organization = await registerOrganization({
        name: values.name.trim(),
        code: values.code.trim(),
        adminFullName: values.adminFullName.trim(),
        adminPhoneNumber: normalizeVnPhone(values.adminPhoneNumber),
        adminEmail: values.adminEmail.trim(),
        adminUsername: username,
        adminPassword: password,
        ...(extra && { ...extra, pageUrl: window.location.href.slice(0, PAGE_URL_MAX_LENGTH) }),
      });
      setCreatedAccount({ code: organization.code, username, password });
      return true;
    } finally {
      setIsSubmitting(false);
    }
  };

  const reset = () => {
    setValues(INITIAL_VALUES);
    setErrors({});
    setCodeEdited(false);
    setCreatedAccount(null);
    latestCodeRef.current = '';
  };

  return { values, errors, isSubmitting, createdAccount, setField, validateField, verifyCode, submit, reset };
}
