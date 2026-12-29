import type { ReactNode } from 'react';
import { Download, SlidersHorizontal, Store, UserPlus, type LucideIcon } from 'lucide-react';

export const asset = (file: string) => `${import.meta.env.BASE_URL}${file}`;
const PAGES: { id: 'add' | 'manage'; label: string; file: string; Icon: LucideIcon }[] = [
  { id: 'add', label: 'Add a merchant', file: 'new-merchant.html', Icon: UserPlus },
  { id: 'manage', label: 'Manage merchants', file: 'manage-merchants.html', Icon: SlidersHorizontal },
];

/** The header both public pages share, and the width of their content */
export function Shell({ page, title, intro, children, footer }: { page: 'add' | 'manage'; title: string; intro: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="flex min-h-full flex-col">
      <header className="border-b border-line-strong bg-walnut">
        <div className="mx-auto flex max-w-[1024px] flex-wrap items-center justify-between gap-x-6 gap-y-3 px-6 py-4 max-sm:px-4">
          <div className="flex items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-md border border-line-strong bg-oak text-brass"><Store size={20} aria-hidden /></span>
            <div>
              <p className="card-title !leading-5 text-brass">Dynamic Quartermaster</p>
              <p className="small">Public Merchant Studio</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <nav aria-label="Pages" className="flex gap-1 rounded-lg border border-line bg-espresso p-1">
              {PAGES.map(({ id, label, file, Icon }) => (
                <a
                  key={id} href={asset(file)} aria-current={id === page ? 'page' : undefined}
                  className={`label flex items-center gap-1.5 rounded border px-3 py-1 transition-colors duration-[120ms] ${id === page ? 'border-brass bg-oak text-brass' : 'border-transparent text-pewter hover:text-cream'}`}
                >
                  <Icon size={15} aria-hidden />{label}
                </a>
              ))}
            </nav>
            <a className="action action-plain" href={asset('templates/merchant-template.zip')} download><Download size={15} className="text-brass" aria-hidden /> Download art template</a>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[1024px] flex-1 px-6 py-8 max-sm:px-4">
        <h1 className="page-title">{title}</h1>
        <p className="mt-1 max-w-[65ch] text-sm/[22px] text-pewter">{intro}</p>
        {children}
      </main>
      {footer}
    </div>
  );
}
