import { Moon, Sun } from 'lucide-react';
import { ActiveView, ThemeMode } from '../types';
import { SaafKarachiLogo } from './SaafKarachiLogo';

interface FooterProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onNavigate: (view: ActiveView) => void;
  onOpenReportModal: () => void;
}

export function Footer({
  theme,
  onToggleTheme,
  onNavigate,
  onOpenReportModal,
}: FooterProps) {
  return (
    <footer className="border-t border-border-hairline bg-surface mt-20">
      <div className="max-w-[1160px] mx-auto px-5 sm:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5">
            <div className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-ink">
              <SaafKarachiLogo size={30} />
              Saaf Karachi
            </div>
            <p className="mt-3 text-sm text-ink-muted max-w-sm leading-relaxed">
              Independent citizen platform for documenting waste hotspots,
              tracking sanitation requests across Karachi&rsquo;s seven districts,
              and coordinating neighborhood cleanup drives.
            </p>
            <button
              type="button"
              onClick={onToggleTheme}
              className="mt-5 inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-ink-muted hover:text-ink bg-surface-muted border border-border-hairline rounded-md cursor-pointer transition-colors"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5" />
                  Switch to Sandstone Light
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5" />
                  Switch to Obsidian Dark
                </>
              )}
            </button>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-xs font-semibold text-ink mb-3">Navigation</h3>
            <ul className="space-y-2 text-sm text-ink-muted">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate(ActiveView.Overview)}
                  className="hover:text-ink transition-colors cursor-pointer"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate(ActiveView.Reports)}
                  className="hover:text-ink transition-colors cursor-pointer"
                >
                  Neighborhood Reports
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate(ActiveView.Map)}
                  className="hover:text-ink transition-colors cursor-pointer"
                >
                  District Map
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate(ActiveView.Drives)}
                  className="hover:text-ink transition-colors cursor-pointer"
                >
                  Cleanup Drives
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate(ActiveView.Impact)}
                  className="hover:text-ink transition-colors cursor-pointer"
                >
                  Impact &amp; Drain Watch
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate(ActiveView.Citizen)}
                  className="hover:text-ink transition-colors cursor-pointer"
                >
                  Citizen Portal
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate(ActiveView.Employee)}
                  className="hover:text-ink transition-colors cursor-pointer"
                >
                  Cleaning Staff Portal
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate(ActiveView.Admin)}
                  className="hover:text-ink transition-colors cursor-pointer"
                >
                  Admin Portal
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate(ActiveView.About)}
                  className="hover:text-ink transition-colors cursor-pointer"
                >
                  About Saaf Karachi
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenReportModal}
                  className="hover:text-civic transition-colors cursor-pointer"
                >
                  Submit a Report
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h3 className="text-xs font-semibold text-ink mb-3">
              Karachi Municipal Helplines
            </h3>
            <ul className="space-y-2 text-sm text-ink-muted">
              <li className="flex items-center justify-between gap-4 border-b border-border-hairline/70 pb-2">
                <span>Solid Waste Management (SSWMB)</span>
                <span className="font-mono tabular-nums text-ink font-medium">
                  1128
                </span>
              </li>
              <li className="flex items-center justify-between gap-4 border-b border-border-hairline/70 pb-2">
                <span>Water &amp; Sewerage (KWSC)</span>
                <span className="font-mono tabular-nums text-ink font-medium">
                  1339
                </span>
              </li>
              <li className="flex items-center justify-between gap-4">
                <span>Civic Emergency Rescue</span>
                <span className="font-mono tabular-nums text-ink font-medium">
                  1122
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-border-hairline/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-ink-subtle">
          <span>© 2026 Saaf Karachi Civic Initiative</span>
          <span>Accounts and reports stored locally in this browser.</span>
        </div>
      </div>
    </footer>
  );
}
