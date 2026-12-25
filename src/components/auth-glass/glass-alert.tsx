export const GlassAlert = ({ children }: { children: React.ReactNode }) => (
  <div role="alert" className="rounded-lg border border-red-300/40 bg-red-500/20 p-2.5 text-sm text-red-100">
    {children}
  </div>
);
