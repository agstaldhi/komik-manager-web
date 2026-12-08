import { BookOpen, Database, Edit3, Shield } from "lucide-react";

export const About = () => {
  const capabilities = [
    {
      icon: BookOpen,
      title: "Titles and alternative names",
      desc: "Record primary titles, alternative titles, reading links, cover art, and your last read episode in one searchable catalog.",
    },
    {
      icon: Edit3,
      title: "Inline episode updates",
      desc: "Double-click any episode number directly in the table to update your reading progress without opening a full form.",
    },
    {
      icon: Database,
      title: "JSON, CSV backups and duplicate checks",
      desc: "Export or batch import your catalog anytime and scan for overlapping titles or URLs before duplicates build up.",
    },
    {
      icon: Shield,
      title: "Role-based session access",
      desc: "Google sign-in unlocks full catalog editing and bulk actions, while Guest Mode provides safe view-only browsing.",
    },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-10">
      <section className="pb-6 border-b border-line-subtle space-y-3">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-ink-primary">
          About Comic Gio
        </h1>
        <p className="text-base text-ink-secondary leading-relaxed max-w-2xl">
          Comic Gio is a personal archive built to keep track of comics, manga, and manhwa reading progress across external reading sites.
        </p>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <section aria-labelledby="capabilities-heading" className="lg:col-span-7 space-y-4">
          <h2 id="capabilities-heading" className="text-xl font-bold text-ink-primary">
            Core Capabilities
          </h2>
          <ul className="divide-y divide-line-subtle border-y border-line-subtle">
            {capabilities.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.title} className="py-4 flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-[8px] bg-accent-soft text-accent flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-ink-primary">{item.title}</h3>
                    <p className="text-sm text-ink-secondary leading-relaxed">{item.desc}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <aside
          aria-labelledby="tech-heading"
          className="lg:col-span-5 bg-surface/95 border border-line-subtle rounded-[14px] p-6 shadow-[var(--shadow-sm)] space-y-4"
        >
          <h2 id="tech-heading" className="text-lg font-bold text-ink-primary pb-3 border-b border-line-subtle">
            Technical Stack
          </h2>
          <dl className="divide-y divide-line-subtle text-sm">
            <div className="py-3 space-y-1">
              <dt className="font-semibold text-ink-muted text-xs">Frontend &amp; Styling</dt>
              <dd className="font-bold text-ink-primary">React 19, Vite, JavaScript, Tailwind CSS v3</dd>
            </div>
            <div className="py-3 space-y-1">
              <dt className="font-semibold text-ink-muted text-xs">Database &amp; Auth</dt>
              <dd className="font-bold text-ink-primary">Supabase PostgreSQL, Google OAuth, Anonymous Auth</dd>
            </div>
            <div className="py-3 space-y-1">
              <dt className="font-semibold text-ink-muted text-xs">Table Architecture</dt>
              <dd className="font-bold text-ink-primary">
                Adaptive responsive data table with inline editing, bulk selection, sticky headers, and incremental scroll loading
              </dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
};
