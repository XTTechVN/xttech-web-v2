'use client';

import { useEffect, useRef, useState } from 'react';
import { LayoutGroup, motion } from 'motion/react';
import { Bell, ChevronLeft, ChevronRight, LogOut, Menu, Plus, Search } from 'lucide-react';
import { HEADINGS, NAV, NOTES, type ScreenId } from '../_constants/wireframe.constants';
import { Screen } from './screens';
import './wireframe.css';

const TOGGLE = 'min-h-9 rounded-control border px-3 text-sm';
const toggle = (on: boolean) => `${TOGGLE} ${on ? 'border-primary bg-primary text-white' : 'border-slate-300 bg-white text-slate-700'}`;

// drawer = menu trượt ở điện thoại: không có khung trắng bên cạnh nên mục đang chọn chỉ bo tròn, không khoét góc
function Sidebar({ active, collapsed, drawer, onSelect, onToggle }: { active: ScreenId; collapsed: boolean; drawer?: boolean; onSelect: (s: ScreenId) => void; onToggle: () => void }) {
  const label = drawer ? 'wf-label wf-still' : 'wf-label';
  return (
    <nav aria-label="Menu wireframe" className={`flex h-full flex-col gap-1 overflow-x-hidden overflow-y-auto py-3 pl-2 text-white/70 transition-[width] duration-500 ease-out ${collapsed ? 'w-16' : 'w-56'}`}>
      <div className="mb-3 flex items-center gap-2 pl-1.5 pr-2">
        {!collapsed && (
          <>
            <span className="size-9 flex-none rounded-full bg-white/15" />
            <span className={`${label} min-w-0 flex-1 whitespace-nowrap leading-tight`}>
              <span className="block font-heading text-sm font-semibold text-white">XTTECH</span>
              <span className="block truncate text-xs">Quản trị nền tảng</span>
            </span>
          </>
        )}
        <button type="button" onClick={onToggle} aria-label={collapsed ? 'Mở rộng menu' : 'Thu gọn menu'} className="grid size-9 flex-none place-items-center rounded-full bg-white/10 hover:bg-white/20">
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>
      {NAV.map((item) => {
        const on = item.id === active || (item.id === 'orgs' && active === 'org');
        const Icon = item.icon;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item.id)}
            aria-current={on ? 'page' : undefined}
            title={item.label}
            // Mục đang mở "khoét" liền vào khung nội dung trắng (như video)
            className={`relative flex min-h-11 flex-none items-center gap-2 pl-[15px] pr-3 text-left text-sm transition-colors duration-300 ${on ? `font-medium text-primary ${drawer ? 'mr-2' : ''}` : 'mr-2 rounded-full hover:bg-white/10 hover:text-white'}`}
          >
            {on && <motion.span layoutId="pill" className={`absolute inset-0 bg-white ${drawer ? 'rounded-full' : 'wf-notch rounded-l-full'}`} transition={{ type: 'spring', stiffness: 380, damping: 34 }} />}
            <Icon size={18} className="relative flex-none" aria-hidden="true" />
            {!collapsed && <span className={`${label} relative min-w-0 flex-1 truncate`}>{item.label}</span>}
            {!collapsed && 'badge' in item && <span className="relative rounded-full bg-warning px-1.5 text-xs text-white">{item.badge}</span>}
          </button>
        );
      })}
      {/* Mọi khối 36px và icon menu chung một trục dọc, ở cả hai trạng thái */}
      <div className="mt-auto flex flex-col gap-2 pr-2 pt-3">
        <div className="flex items-center gap-2 rounded-block bg-white/10 px-1.5 py-2">
          <span className="grid size-9 flex-none place-items-center rounded-full border-4 border-hero-accent border-r-white/20 text-[10px] text-white">65%</span>
          {!collapsed && (
            <span className={`${label} min-w-0 whitespace-nowrap text-xs leading-tight`}>
              <span className="block text-white">Trả phí quý này</span>
              <span className="block truncate">31/48 doanh nghiệp</span>
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 pl-1.5">
          <span className="size-9 flex-none rounded-full bg-hero-accent" />
          {!collapsed && (
            <>
              <span className="min-w-0 flex-1 truncate text-xs text-white">platform@demo.vn</span>
              <LogOut size={16} aria-label="Đăng xuất" />
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

function Shell({ initial, loading }: { initial: ScreenId; loading: boolean }) {
  const [screen, setScreen] = useState<ScreenId>(initial);
  // Như video: menu mở đầu ở dạng thu gọn rồi tự bung ra
  const [collapsed, setCollapsed] = useState(true);
  const [switching, setSwitching] = useState(false);
  const switchTimer = useRef<number>(undefined);
  const expandTimer = useRef<number>(undefined);
  useEffect(() => {
    expandTimer.current = window.setTimeout(() => setCollapsed(false), 1500);
    return () => {
      window.clearTimeout(expandTimer.current);
      window.clearTimeout(switchTimer.current);
    };
  }, []);
  const [menu, setMenu] = useState(false);
  const h = HEADINGS[screen];
  // Đổi màn: khung xương chớp ngắn rồi nội dung hiện lần lượt
  const select = (s: ScreenId) => {
    setMenu(false);
    if (s === screen) return;
    setScreen(s);
    setSwitching(true);
    window.clearTimeout(switchTimer.current);
    switchTimer.current = window.setTimeout(() => setSwitching(false), 450);
  };
  const busy = loading || switching;

  return (
    <>
      <div className="wf-frame relative flex h-[44rem] max-h-[calc(100dvh-1rem)] overflow-hidden rounded-block md:py-2 md:pr-2">
        <div className="wf-slide hidden md:block">
          <LayoutGroup id="desktop">
            <Sidebar
              active={screen}
              collapsed={collapsed}
              onSelect={select}
              onToggle={() => {
                window.clearTimeout(expandTimer.current);
                setCollapsed((c) => !c);
              }}
            />
          </LayoutGroup>
        </div>
        {menu && (
          <div className="absolute inset-0 z-10 md:hidden">
            {/* Lớp nền phủ toàn khung, sidebar nằm đè lên trên */}
            <button type="button" aria-label="Đóng menu" onClick={() => setMenu(false)} className="wf-fade absolute inset-0 bg-slate-900/40" />
            <div className="wf-slide relative h-full w-fit bg-linear-to-b from-primary to-hero-bg-from">
              <LayoutGroup id="mobile">
                <Sidebar drawer active={screen} collapsed={false} onSelect={select} onToggle={() => setMenu(false)} />
              </LayoutGroup>
            </div>
          </div>
        )}
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-white md:rounded-block">
          <div className="flex h-14 flex-none items-center gap-2 px-3 md:px-5">
            <button type="button" aria-label="Mở menu" onClick={() => setMenu(true)} className="grid size-9 flex-none place-items-center md:hidden">
              <Menu size={20} />
            </button>
            <span className="hidden flex-none text-sm text-slate-500 lg:block">Thứ Sáu, 25/12</span>
            <div className="ml-auto flex h-9 min-w-0 flex-1 items-center gap-2 rounded-control bg-primary/5 px-3 text-sm text-slate-400 md:max-w-sm">
              <Search size={16} className="flex-none" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate">Tìm doanh nghiệp, người dùng…</span>
              <kbd className="hidden text-xs sm:block">⌘K</kbd>
            </div>
            <span className="grid size-9 flex-none place-items-center">
              <Bell size={18} aria-label="Thông báo" />
            </span>
            <span className="wf-btn grid size-9 flex-none place-items-center rounded-full bg-primary text-white">
              <Plus size={18} aria-label="Tạo nhanh" />
            </span>
          </div>
          <div className="flex-1 overflow-y-auto px-3 pb-4 md:px-5" aria-busy={busy}>
            <div key={`head-${screen}`} className="wf-stagger mb-3 flex flex-wrap items-end justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-medium text-primary">{h.eyebrow}</p>
                <h1 className="font-heading text-xl font-semibold md:text-2xl">{h.title}</h1>
                <p className="text-sm text-slate-500">{h.description}</p>
              </div>
              <div className="flex gap-2">
                {h.secondary && <span className="flex min-h-10 items-center wf-btn rounded-full border border-primary/25 px-4 text-sm">{h.secondary}</span>}
                {h.action && (
                  <span className="flex min-h-10 items-center gap-1 wf-btn rounded-full bg-primary px-4 text-sm font-medium text-white">
                    <Plus size={16} aria-hidden="true" />
                    {h.action}
                  </span>
                )}
              </div>
            </div>
            {busy ? (
              <div className="flex animate-pulse flex-col gap-3">
                <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                  {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="h-24 rounded-block bg-primary/5" />
                  ))}
                </div>
                <div className="h-72 rounded-block bg-primary/5" />
              </div>
            ) : (
              <div key={`body-${screen}`} className="wf-stagger flex flex-col gap-3">
                {screen === 'orgs' && (
                  <button type="button" onClick={() => select('org')} className="self-start text-sm font-medium text-primary underline">
                    Xem màn chi tiết doanh nghiệp →
                  </button>
                )}
                <Screen screen={screen} />
              </div>
            )}
          </div>
        </div>
      </div>
      <section className="rounded-block border border-dashed border-slate-400 bg-white p-3 text-sm">
        <h2 className="font-heading font-semibold">Ghi chú: {h.title}</h2>
        <ul className="mt-1 list-disc pl-5 text-slate-600">
          {NOTES[screen].map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      </section>
    </>
  );
}

// bare = bản nhúng trong khung điện thoại, không có thanh công cụ
export function Wireframe({ bare }: { bare: boolean }) {
  const [loading, setLoading] = useState(false);
  const [phone, setPhone] = useState(false);
  const [run, setRun] = useState(0); // tăng để dựng lại khung, xem lại hiệu ứng mở

  return (
    <main className="wf min-h-dvh bg-slate-100 p-2 font-body text-slate-900 md:p-4">
      <div className="mx-auto flex max-w-7xl flex-col gap-3">
        {!bare && (
          <div className="flex flex-wrap items-center gap-2">
            <p className="mr-auto font-heading font-semibold">Wireframe khu Quản trị nền tảng · dữ liệu giả</p>
            <button type="button" onClick={() => setRun((n) => n + 1)} className={toggle(false)}>
              Phát lại hiệu ứng
            </button>
            <button type="button" aria-pressed={loading} onClick={() => setLoading((v) => !v)} className={toggle(loading)}>
              Đang tải
            </button>
            <button type="button" aria-pressed={phone} onClick={() => setPhone((v) => !v)} className={`${toggle(phone)} hidden md:block`}>
              Điện thoại 375
            </button>
          </div>
        )}
        {phone ? <iframe title="Bản điện thoại" src="/wireframe?bare=1" className="mx-auto h-[52rem] w-[375px] rounded-block border border-slate-400" /> : <Shell key={run} initial="overview" loading={loading} />}
      </div>
    </main>
  );
}
