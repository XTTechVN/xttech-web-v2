'use client';

import { Input } from '@/components';
import { DrawerSection, Select } from '@/components-remake';
import { REPRESENTATIVE_SALUTATION_MAP } from '@/config';
import type { OrganizationTextFields } from '@/types';
import { cn } from '@/utils/cn';
import { PROFILE_FIELD_GROUPS } from '../_constants/organization-form.constants';
import type { ProfileFormValues } from '../_utils/profile-form';

interface ProfileFormProps {
  values: ProfileFormValues;
  readOnly: boolean;
  onChange: (key: keyof OrganizationTextFields, value: string) => void;
}

const SALUTATION_OPTIONS = Object.entries(REPRESENTATIVE_SALUTATION_MAP).map(([value, label]) => ({ value, label }));

export function ProfileForm({ values, readOnly, onChange }: ProfileFormProps) {
  return (
    <>
      {PROFILE_FIELD_GROUPS.map((group) => (
        <DrawerSection key={group.title} title={group.title} hint={group.hint}>
          <div className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-[repeat(2,minmax(0,1fr))]">
            {group.fields.map((field) => (
              <div key={field.key} className={cn('min-w-0', field.wide && 'md:col-span-2')}>
                {field.type === 'salutation' ? (
                  <Select
                    label={field.label}
                    value={values[field.key]}
                    options={SALUTATION_OPTIONS}
                    disabled={readOnly}
                    placeholder="Chọn danh xưng"
                    clearLabel="Không chọn"
                    onChange={(value) => onChange(field.key, value)}
                  />
                ) : (
                  <Input
                    id={`org-${field.key}`}
                    label={field.label}
                    type={field.type ?? 'text'}
                    maxLength={field.maxLength}
                    placeholder={readOnly ? undefined : field.placeholder}
                    readOnly={readOnly}
                    className={cn(readOnly && 'bg-slate-50')}
                    fullWidth
                    value={values[field.key]}
                    onChange={(event) => onChange(field.key, event.target.value)}
                  />
                )}
              </div>
            ))}
          </div>
        </DrawerSection>
      ))}
    </>
  );
}
