export function PageHeader({ title, subtitle, icon: Icon, tint = "from-primary to-cyan", actions }: {
  title: string; subtitle?: string; icon?: React.ElementType; tint?: string; actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
      <div className="flex items-center gap-4">
        {Icon && (
          <div className={`size-12 rounded-2xl grid place-items-center bg-gradient-to-br ${tint} shadow-lg`}>
            <Icon className="size-6 text-white" />
          </div>
        )}
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold">{title}</h1>
          {subtitle && <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}
