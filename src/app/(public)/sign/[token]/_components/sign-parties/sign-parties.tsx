import type { PublicParty } from '@/types';

interface PartyCardProps {
  title: string;
  name?: string | null;
  lines: (string | null | undefined)[];
}

function PartyCard({ title, name, lines }: PartyCardProps) {
  const visible = lines.filter((line): line is string => Boolean(line));
  return (
    <div className="rounded-xl border border-stone-200 border-l-4 border-l-primary bg-white p-3 text-xs shadow-sm">
      <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-primary">{title}</div>
      <div className="text-sm font-semibold text-stone-900">{name || '—'}</div>
      <ul className="mt-1 space-y-0.5 text-stone-600">
        {visible.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </div>
  );
}

const toPartyLines = (party?: PublicParty | null) => [
  party?.representative
    ? `Đại diện: ${party.representative}${party.representativeRole ? ` (${party.representativeRole})` : ''}`
    : null,
  party?.phone ? `ĐT: ${party.phone}` : null,
  party?.email ? `Email: ${party.email}` : null,
  party?.address ? `Địa chỉ: ${party.address}` : null,
  party?.taxCode ? `MST: ${party.taxCode}` : null,
];

interface SignPartiesProps {
  partyA?: PublicParty | null;
  partyB?: PublicParty | null;
}

export function SignParties({ partyA, partyB }: SignPartiesProps) {
  return (
    <section aria-label="Các bên" className="grid gap-3 sm:grid-cols-2">
      <PartyCard title="Bên A · Khách hàng" name={partyA?.name} lines={toPartyLines(partyA)} />
      {partyB && <PartyCard title="Bên B · Đơn vị cung cấp" name={partyB.name} lines={toPartyLines(partyB)} />}
    </section>
  );
}
