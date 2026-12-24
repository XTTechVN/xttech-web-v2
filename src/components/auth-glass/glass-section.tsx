interface GlassSectionProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

// Tiêu đề + form nằm trên thẻ kính; hiện dần sau khi vách chéo đã quét qua
export const GlassSection = ({ title, subtitle, children }: GlassSectionProps) => (
  <div className="account-content flex flex-col gap-6">
    <header className="flex flex-col gap-1.5">
      <h1 className="font-heading text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="text-sm text-white/75">{subtitle}</p>
    </header>
    {children}
  </div>
);
