import { ListPlus, Moon, Sun } from 'lucide-react';
import { navigationItems } from './navigation';
import { useResolvedTheme } from './useResolvedTheme';
import { useUI } from './uiStore';
import { quickTaskShortcut } from '../features/study/QuickTaskDialog';

export default function GlassNavigation({ quickTaskEnabled, onQuickTask }: {
  quickTaskEnabled: boolean;
  onQuickTask: () => void;
}) {
  const { view, setView, theme, toggleTheme } = useUI();
  const dark = useResolvedTheme(theme) === 'dark';
  const ThemeIcon = dark ? Moon : Sun;

  return <nav className="glass-nav" aria-label="Main navigation">
    {navigationItems.map(({ view: page, icon: Icon }) =>
      <button type="button" key={page} aria-label={page} data-nav-label={page}
        aria-current={view === page ? 'page' : undefined} onClick={() => setView(page)}>
        <Icon size={16} aria-hidden="true"/>
      </button>,
    )}
    <button type="button" aria-label="Quick add task" data-nav-label="Quick add task" aria-keyshortcuts={quickTaskShortcut}
      disabled={!quickTaskEnabled} onClick={onQuickTask}>
      <ListPlus size={16} aria-hidden="true"/>
    </button>
    <button type="button" className="glass-nav-theme" role="switch" aria-label="Dark theme" aria-checked={dark}
      data-nav-label={dark ? 'Switch to light theme' : 'Switch to dark theme'} onClick={toggleTheme}>
      <span className="glass-nav-theme-track" aria-hidden="true">
        <span><ThemeIcon size={12}/></span>
      </span>
    </button>
  </nav>;
}
