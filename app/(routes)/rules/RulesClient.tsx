'use client';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import clsx from 'clsx';
import {
  ArrowLeft, ArrowRight, Check, Crosshair, Drama, Landmark, Lightbulb, LifeBuoy, Link2, Scale, ScrollText, Search, Swords, UserX, X, type LucideIcon,
} from 'lucide-react';
import { RULES, RULE_CATEGORIES, type Rule } from '@/lib/rules';

const ICONS: Record<string, LucideIcon> = {
  rp: Drama, general: ScrollText, law: Scale, admin: LifeBuoy, crime: Crosshair, robbery: Landmark, kidnap: UserX, gangs: Swords,
};

/** `no` is the number shown on the rule (e.g. 4.2) and `id` its link (/rules#crime-2) */
type Numbered = Rule & { no: string; id: string };
const CATEGORIES = RULE_CATEGORIES.map((c, i) => ({
  ...c,
  Icon: ICONS[c.key] ?? ScrollText,
  items: RULES.filter((r) => r.category === c.key).map<Numbered>((r, j) => ({ ...r, no: `${i + 1}.${j + 1}`, id: `${c.key}-${j + 1}` })),
})).filter((c) => c.items.length > 0);

export default function RulesClient({ lang, L }: { lang: string; L: any }) {
  const isAr = lang === 'ar';
  const [current, setCurrent] = useState(CATEGORIES[0].key);
  const [query, setQuery] = useState('');
  const [target, setTarget] = useState<string | null>(null); // rule to scroll to and outline
  const top = useRef<HTMLDivElement>(null);

  // /rules#gangs opens a category, /rules#gangs-2 a single rule
  useEffect(() => {
    const open = () => {
      const hash = decodeURIComponent(window.location.hash.slice(1));
      const cat = CATEGORIES.find((c) => c.key === hash || c.items.some((r) => r.id === hash));
      if (!cat) return;
      setQuery('');
      setCurrent(cat.key);
      setTarget(cat.key === hash ? null : hash);
    };
    open();
    window.addEventListener('hashchange', open);
    return () => window.removeEventListener('hashchange', open);
  }, []);

  const q = query.trim().toLowerCase();
  const searching = q.length >= 2;

  useEffect(() => {
    if (target && !searching) document.getElementById(target)?.scrollIntoView({ block: 'center' });
  }, [target, current, searching]);

  function go(key: string, rule: string | null = null) {
    setQuery('');
    setCurrent(key);
    setTarget(rule);
    window.history.replaceState(null, '', `#${rule ?? key}`);
    if (!rule && top.current && top.current.getBoundingClientRect().top < 0) top.current.scrollIntoView();
  }

  const results = useMemo(
    () =>
      q.length < 2
        ? []
        : CATEGORIES.flatMap((cat) =>
            cat.items
              .filter((r) =>
                [r.titleAr, r.titleEn, r.textAr, r.textEn, r.textArBelow, r.textEnBelow, ...(r.rows ?? []).flatMap((x) => [x.typeAr, x.typeEn])]
                  .some((v) => v?.toLowerCase().includes(q))
              )
              .map((rule) => ({ rule, cat }))
          ),
    [q]
  );

  const index = CATEGORIES.findIndex((c) => c.key === current);
  const active = CATEGORIES[index];
  const prev = CATEGORIES[index - 1];
  const next = CATEGORIES[index + 1];
  const name = (c: { titleAr: string; titleEn: string }) => (isAr ? c.titleAr : c.titleEn);
  const Back = isAr ? ArrowRight : ArrowLeft;
  const Forward = isAr ? ArrowLeft : ArrowRight;

  return (
    // clip instead of the shell's hidden: hidden would stop the category list from sticking
    <main className="page-shell !overflow-clip text-white">
      <div className="mx-auto max-w-7xl px-4 pb-24 pt-28 md:pt-36">
        <header className="mx-auto mb-10 max-w-3xl text-center">
          <span className="pill mb-4">
            <ScrollText className="h-3.5 w-3.5" />
            {isAr ? `${RULES.length} قانون · ${CATEGORIES.length} أقسام` : `${RULES.length} rules · ${CATEGORIES.length} sections`}
          </span>
          <h1 className="section-title"><span className="text-gradient">{L.rules.title}</span></h1>
          <div className="mx-auto mt-4 h-1 w-16 rounded-full bg-brand" />
          <p className="mt-5 text-white/65">{L.rules.body}</p>

          <div className="relative mt-8">
            <Search className="pointer-events-none absolute start-4 top-1/2 h-5 w-5 -translate-y-1/2 text-white/40" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label={isAr ? 'ابحث في القوانين' : 'Search the rules'}
              placeholder={isAr ? 'ابحث في القوانين… (مثال: رهائن، سرقة)' : 'Search the rules… (e.g. hostage, robbery)'}
              className="field mt-0 h-14 rounded-2xl pe-12 ps-12 text-base"
            />
            {query && (
              <button
                onClick={() => setQuery('')}
                className="absolute end-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-white/50 hover:bg-white/10 hover:text-white"
                aria-label={isAr ? 'مسح' : 'Clear'}
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </header>

        <div ref={top} className="scroll-mt-24 lg:grid lg:grid-cols-[270px_minmax(0,1fr)] lg:items-start lg:gap-8">
          {/* Categories: a list at the side on desktop, a swipeable row on phones */}
          <nav
            aria-label={isAr ? 'أقسام القوانين' : 'Rule sections'}
            className="sticky top-[4.75rem] z-20 -mx-4 mb-6 overflow-x-auto border-b border-white/[0.06] bg-ink/90 px-4 py-3 backdrop-blur-xl [scrollbar-width:none] lg:top-28 lg:mx-0 lg:mb-0 lg:overflow-visible lg:rounded-2xl lg:border lg:bg-surface/70 lg:p-2"
          >
            <ul className="flex w-max gap-2 lg:w-auto lg:flex-col lg:gap-1">
              {CATEGORIES.map((c) => {
                const on = !searching && c.key === current;
                return (
                  <li key={c.key}>
                    <CategoryButton on={on} onClick={() => go(c.key)}>
                      <c.Icon className={clsx('h-4 w-4 shrink-0 lg:h-5 lg:w-5', on ? 'text-ink' : 'text-brand')} />
                      <span className="flex-1 whitespace-nowrap text-start lg:whitespace-normal">{name(c)}</span>
                      <span className={clsx('text-xs', on ? 'text-ink/60' : 'text-white/35')}>{c.items.length}</span>
                    </CategoryButton>
                  </li>
                );
              })}
            </ul>
          </nav>

          {searching ? (
            <section aria-live="polite">
              <p className="mb-4 text-sm text-white/50">
                {isAr ? `${results.length} نتيجة` : `${results.length} result${results.length === 1 ? '' : 's'}`}
              </p>
              {results.length === 0 && (
                <div className="card p-10 text-center text-white/60">
                  <Search className="mx-auto mb-3 h-8 w-8 text-white/25" />
                  {isAr ? 'لا توجد نتائج. جرّب كلمة أخرى.' : 'No rules found. Try another word.'}
                </div>
              )}
              <div className="space-y-4">
                {results.map(({ rule, cat }) => (
                  <RuleCard key={rule.id} rule={rule} isAr={isAr} q={q}>
                    <button onClick={() => go(cat.key, rule.id)} className="pill mt-4 transition hover:bg-brand hover:text-ink">
                      <cat.Icon className="h-3.5 w-3.5" /> {name(cat)}
                    </button>
                  </RuleCard>
                ))}
              </div>
            </section>
          ) : (
            <section>
              <div className="mb-5 flex items-center gap-4">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-brand/30 bg-brand/10 text-brand"><active.Icon className="h-6 w-6" /></span>
                <div>
                  <h2 className="text-2xl font-extrabold">{name(active)}</h2>
                  <p className="text-sm text-white/45">
                    {isAr ? `القسم ${index + 1} من ${CATEGORIES.length}` : `Section ${index + 1} of ${CATEGORIES.length}`}
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                {active.items.map((r) => <RuleCard key={r.id} rule={r} isAr={isAr} q="" marked={r.id === target} />)}
              </div>

              <div className="mt-8 grid gap-3 sm:grid-cols-2">
                {prev ? (
                  <button onClick={() => go(prev.key)} className="card card-hover flex items-center gap-3 p-4 text-start">
                    <Back className="h-5 w-5 shrink-0 text-brand" />
                    <span><span className="block text-xs text-white/45">{isAr ? 'السابق' : 'Previous'}</span><b>{name(prev)}</b></span>
                  </button>
                ) : <span className="hidden sm:block" />}
                {next && (
                  <button onClick={() => go(next.key)} className="card card-hover flex items-center justify-end gap-3 p-4 text-end">
                    <span><span className="block text-xs text-white/45">{isAr ? 'التالي' : 'Next'}</span><b>{name(next)}</b></span>
                    <Forward className="h-5 w-5 shrink-0 text-brand" />
                  </button>
                )}
              </div>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}

/** Keeps the selected category visible in the swipeable row on phones. */
function CategoryButton({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const row = ref.current?.closest('nav');
    if (!on || !row || !ref.current || row.scrollWidth <= row.clientWidth) return;
    const b = ref.current.getBoundingClientRect(), r = row.getBoundingClientRect();
    row.scrollBy({ left: b.left + b.width / 2 - (r.left + r.width / 2), behavior: 'smooth' });
  }, [on]);
  return (
    <button
      ref={ref}
      onClick={onClick}
      aria-current={on ? 'true' : undefined}
      className={clsx(
        'flex w-full items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition lg:gap-3 lg:py-2.5',
        on ? 'bg-brand text-ink' : 'bg-white/[0.04] text-white/70 hover:bg-white/[0.08] hover:text-white lg:bg-transparent'
      )}
    >
      {children}
    </button>
  );
}

function RuleCard({ rule, isAr, q, marked, children }: { rule: Numbered; isAr: boolean; q: string; marked?: boolean; children?: ReactNode }) {
  const [copied, setCopied] = useState(false);
  const below = isAr ? rule.textArBelow : rule.textEnBelow;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/rules#${rule.id}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked by the browser */
    }
  }

  return (
    <article id={rule.id} className={clsx('card group scroll-mt-36 p-5 sm:p-6', marked && '!border-brand/60 ring-1 ring-brand/40')}>
      <header className="mb-3 flex items-start gap-3">
        <span dir="ltr" className="mt-0.5 shrink-0 rounded-md bg-brand/10 px-2 py-0.5 text-sm font-bold tabular-nums text-brand">{rule.no}</span>
        <h3 className="flex-1 text-lg font-bold leading-snug"><Mark text={isAr ? rule.titleAr : rule.titleEn} q={q} /></h3>
        <button
          onClick={copyLink}
          className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-white/35 transition hover:bg-white/10 hover:text-white"
          title={copied ? (isAr ? 'تم النسخ' : 'Copied') : isAr ? 'نسخ رابط القانون' : 'Copy link to this rule'}
          aria-label={isAr ? 'نسخ رابط القانون' : 'Copy link to this rule'}
        >
          {copied ? <Check className="h-4 w-4 text-brand" /> : <Link2 className="h-4 w-4" />}
        </button>
      </header>

      {rule.type === 'table' && rule.columns && rule.rows ? (
        <div className="mb-4 overflow-x-auto rounded-xl border border-white/10">
          <table className="w-full min-w-[520px] text-sm">
            <thead className="bg-brand/10 text-brand">
              <tr>{rule.columns.map((c) => <th key={c.key} className="px-4 py-3 text-center font-semibold first:text-start">{isAr ? c.labelAr : c.labelEn}</th>)}</tr>
            </thead>
            <tbody>
              {rule.rows.map((row) => (
                <tr key={row.typeEn} className="border-t border-white/[0.06] hover:bg-white/[0.03]">
                  {rule.columns!.map((c) => (
                    <td key={c.key} className="px-4 py-3 text-center tabular-nums text-white/80 first:text-start first:font-semibold first:text-white">
                      {c.key === 'type' ? <Mark text={isAr ? row.typeAr : row.typeEn} q={q} /> : row[c.key] ?? '-'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <RuleText text={(isAr ? rule.textAr : rule.textEn) ?? ''} q={q} />
      )}
      {below && <RuleText text={below} q={q} />}
      {children}
    </article>
  );
}

/** Turns the plain rule text into paragraphs, lists, small headings and example boxes (format: see lib/rules.ts). */
function RuleText({ text, q }: { text: string; q: string }) {
  const lines = text.split(/\r?\n+/).map((s) => s.trim()).filter(Boolean);
  return (
    <div className="space-y-2.5 leading-relaxed text-white/75">
      {lines.map((line, i) => {
        if (/^(for example|example|مثال)\b|^مثال/i.test(line) && !/[:：]$/.test(line))
          return (
            <p key={i} className="flex gap-3 rounded-xl border border-brand/20 bg-brand/[0.06] px-4 py-3 text-sm text-white/80">
              <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
              <span><Mark text={line} q={q} /></span>
            </p>
          );

        const bullet = /^([•\-*]|\d+[.)])\s*/.exec(line);
        const body = bullet ? line.slice(bullet[0].length) : line;
        if (/[:：]$/.test(body) && !bullet) return <p key={i} className="pt-1 font-semibold text-white"><Mark text={body} q={q} /></p>;

        // "Combat Logging: leaving to …" → the term stands out
        const term = /^([^:.،]{2,40}):\s+(.+)$/.exec(body);
        const content = term ? <><b className="font-semibold text-white"><Mark text={term[1]} q={q} />:</b> <Mark text={term[2]} q={q} /></> : <Mark text={body} q={q} />;
        return bullet || term ? (
          <div key={i} className="flex gap-3">
            <span className="mt-[0.65em] h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
            <p className="min-w-0 flex-1">{content}</p>
          </div>
        ) : (
          <p key={i}>{content}</p>
        );
      })}
    </div>
  );
}

/** Highlights the searched word. */
function Mark({ text, q }: { text: string; q: string }) {
  if (q.length < 2) return <>{text}</>;
  const parts = text.split(new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'));
  return <>{parts.map((p, i) => (p.toLowerCase() === q ? <mark key={i} className="rounded bg-brand/25 px-0.5 text-brand">{p}</mark> : p))}</>;
}
