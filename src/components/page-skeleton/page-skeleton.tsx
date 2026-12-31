import { PageHeading } from '@/components-remake';
import { Skeleton } from '@/components/skeleton/skeleton';
import { PAGE_SHAPES, type PageShape } from '@/config/page-skeleton';
import { cn } from '@/utils/cn';

const list = (n: number) => Array.from({ length: n }, (_, i) => i);
const CARD = 'rounded-block border border-slate-200/80 bg-white';

function Stats({ count, tall }: { count: number; tall?: boolean }) {
  return (
    <div className={cn('grid grid-cols-2 gap-2 md:gap-3', count === 2 && 'md:grid-cols-2', count % 3 === 0 ? 'md:grid-cols-3' : count > 2 && 'md:grid-cols-4')}>
      {list(count).map((i) => (
        <div key={i} className={cn('pf-card flex gap-3 rounded-block p-3 md:p-4', tall ? 'flex-col' : 'items-center')}>
          <Skeleton className="size-9 flex-none rounded-control bg-white md:size-10" />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Skeleton className="h-3 w-2/3" />
            <Skeleton className="h-6 w-10" />
          </div>
        </div>
      ))}
    </div>
  );
}

function Rows({ count }: { count: number }) {
  return (
    <div className={cn(CARD, 'divide-y divide-slate-100')}>
      {list(count).map((i) => (
        <div key={i} className="flex h-14 items-center gap-4 px-4">
          <Skeleton className="size-8 flex-none rounded-full" />
          <Skeleton className="h-3.5 w-40 max-w-[50%]" />
          <Skeleton className="ml-auto h-3.5 w-20" />
          <Skeleton className="hidden h-3.5 w-24 md:block" />
          <Skeleton className="hidden h-3.5 w-28 xl:block" />
        </div>
      ))}
    </div>
  );
}

function Body({ shape }: { shape: PageShape }) {
  if (shape.body === 'dashboard') {
    return (
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="flex flex-col gap-4 lg:col-span-2">
          {[44, 28, 64].map((h) => (
            <Skeleton key={h} className="rounded-block" style={{ height: h * 4 }} />
          ))}
        </div>
        <div className="flex flex-col gap-4">
          <Skeleton className="h-60 rounded-block" />
          <Skeleton className="h-80 rounded-block" />
        </div>
      </div>
    );
  }
  if (shape.body === 'calendar') {
    return (
      <div className={cn(CARD, 'flex flex-col gap-4 p-4')}>
        <div className="flex justify-between gap-3">
          <Skeleton className="h-9 w-44 rounded-control" />
          <Skeleton className="h-9 w-48 rounded-control" />
        </div>
        <div className="grid grid-cols-7 gap-1">
          {list(35).map((i) => (
            <Skeleton key={i} className="h-16 rounded-control bg-slate-100 md:h-24" />
          ))}
        </div>
      </div>
    );
  }
  if (shape.body === 'map') {
    return (
      <div className="flex flex-col gap-4 md:flex-row">
        <div className="md:w-80">
          <Rows count={6} />
        </div>
        <Skeleton className="h-[60vh] flex-1 rounded-block" />
      </div>
    );
  }
  if (shape.body === 'form') {
    return (
      <div className="grid gap-4 lg:grid-cols-2">
        {list(2).map((col) => (
          <div key={col} className={cn(CARD, 'flex flex-col gap-4 p-4')}>
            <Skeleton className="h-4 w-32" />
            {list(5).map((i) => (
              <div key={i} className="flex flex-col gap-1.5">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-10 w-full rounded-control bg-slate-100" />
              </div>
            ))}
          </div>
        ))}
      </div>
    );
  }
  return (
    <>
      <div className="flex gap-2">
        <Skeleton className="h-10 min-w-0 max-w-sm flex-1 rounded-control" />
        <Skeleton className="h-10 w-20 rounded-control" />
        <Skeleton className="ml-auto h-10 w-10 rounded-control md:w-36" />
      </div>
      <Rows count={8} />
    </>
  );
}

/** Khung xương hiện ngay khi bấm menu, vẽ theo bố cục của trang đích */
export function PageSkeleton({ path }: { path: string }) {
  const shape = PAGE_SHAPES[path];
  return (
    <div className="p-4 font-body md:p-6" aria-busy="true">
      {shape ? (
        <PageHeading className={path === '/app/dashboard' ? 'hidden md:flex' : undefined} title={shape.title} description={shape.description} />
      ) : (
        <Skeleton className="mb-4 h-8 w-1/3 rounded-control" />
      )}
      <div className="flex flex-col gap-3 md:gap-4">
        {shape?.stats ? <Stats count={shape.stats} tall={shape.body === 'dashboard'} /> : null}
        {shape?.tabs && (
          <div className="flex gap-2">
            {list(3).map((i) => (
              <Skeleton key={i} className="h-9 w-24 rounded-control" />
            ))}
          </div>
        )}
        <Body shape={shape ?? { title: '', description: '', body: 'table' }} />
      </div>
    </div>
  );
}
