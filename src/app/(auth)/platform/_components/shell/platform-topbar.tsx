'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut, Menu, Search } from 'lucide-react';
import { Avatar } from '@/components';

interface TopbarProps {
  userName: string;
  email: string;
  avatar?: string;
  onMenu: () => void;
  onLogout: () => void;
}

export function PlatformTopbar({ userName, email, avatar, onMenu, onLogout }: TopbarProps) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [term, setTerm] = useState('');
  const today = new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit' });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    // Từ 768px chia ba cột, hai cột bên bằng nhau để ô tìm nằm giữa
    <div className="flex h-14 flex-none items-center gap-2 px-3 md:grid md:grid-cols-[minmax(6rem,1fr)_minmax(0,24rem)_minmax(6rem,1fr)] lg:grid-cols-[minmax(15rem,1fr)_minmax(0,24rem)_minmax(15rem,1fr)] md:px-6">
      <div className="flex flex-none items-center">
        <button type="button" aria-label="Mở menu" onClick={onMenu} className="grid size-11 place-items-center md:hidden">
          <Menu size={20} />
        </button>
        <span className="hidden whitespace-nowrap text-sm text-slate-500 first-letter:uppercase lg:block">{today}</span>
      </div>
      <form
        role="search"
        className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-control bg-primary/5 px-3 text-sm"
        onSubmit={(e) => {
          e.preventDefault();
          const q = term.trim();
          if (q) router.push(`/platform/users?search=${encodeURIComponent(q)}`);
        }}
      >
        <Search size={16} className="flex-none text-slate-400" aria-hidden="true" />
        <input ref={input} value={term} onChange={(e) => setTerm(e.target.value)} aria-label="Tìm người dùng toàn nền tảng" placeholder="Tìm người dùng…" className="min-w-0 flex-1 bg-transparent outline-none" />
        <kbd className="hidden text-xs text-slate-400 sm:block">Ctrl K</kbd>
      </form>
      <div className="flex h-11 min-w-0 flex-none items-center gap-2 justify-self-end" title={userName}>
        <span className="hidden max-w-32 text-right leading-tight lg:block xl:max-w-56">
          <span className="block truncate text-sm font-medium">{userName}</span>
          <span className="block truncate text-xs text-slate-500">{email}</span>
        </span>
        {/* Chưa có ảnh thì hiện chữ cái đầu của tên */}
        <Avatar src={avatar} name={userName.trim().charAt(0)} alt={userName} className="h-11 w-11 bg-primary/10 [&>span]:text-primary" />
        <button type="button" onClick={onLogout} aria-label="Đăng xuất" title="Đăng xuất" className="grid size-11 flex-none place-items-center rounded-control text-slate-500 hover:bg-primary/10 hover:text-primary">
          <LogOut size={18} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
