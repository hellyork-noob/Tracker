import { useState } from 'react';
import { History, LayoutDashboard, NotebookPen } from 'lucide-react';
import { defaultGlass, glassPresets, glassRgba, glassSliders, matchesGlassPreset, normalizeGlassColor, parseGlassColor, type GlassSettings, type ResolvedTheme } from '../../app/appearance';
import { useAppearance } from '../../app/appearanceStore';

type SliderKey = keyof typeof glassSliders;

function GlassColorInput({ label, value, onChange }: { label: string; value: string; onChange: (color: string) => void }) {
  const { hex, alpha } = parseGlassColor(value) ?? { hex: '#000000', alpha: 1 };
  const [draft, setDraft] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);
  return <div className="glass-color-editor">
    <label>{label} RGBA
      <input type="text" spellCheck={false} autoComplete="off" value={draft ?? glassRgba(hex, alpha)}
        onChange={event => {
          const text = event.target.value;
          setDraft(text);
          const color = normalizeGlassColor(text);
          setInvalid(color === null);
          if (color) onChange(color);
        }}
        onBlur={() => setDraft(null)}
        onKeyDown={event => { if (event.key === 'Enter') event.currentTarget.blur(); }}/>
    </label>
    <input type="color" aria-label={label + ' color picker'} value={hex} onChange={event => {
      setDraft(null);
      setInvalid(false);
      onChange(alpha === 1 ? event.target.value : glassRgba(event.target.value, alpha));
    }}/>
    {invalid && <small role="status">Color kept. Use RGBA with channels from 0 to 255 and alpha from 0 to 1.</small>}
  </div>;
}

export default function BackgroundGlassSettings({ theme }: { theme: ResolvedTheme }) {
  const { preferences, update } = useAppearance();
  const settings = preferences.glass[theme];
  const match = Object.entries(glassPresets).find(([, preset]) =>
    preset.material === settings.material && matchesGlassPreset(settings, preset),
  );
  const setGlass = (changes: Partial<GlassSettings>) => {
    const current = useAppearance.getState().preferences.glass;
    update({ glass: { ...current, [theme]: { ...current[theme], ...changes } } });
  };
  const slider = (key: SliderKey) => {
    const config = glassSliders[key];
    const { label, min, max, unit } = config;
    const display = (value: number) => 'inverted' in config ? 100 - value : value;
    return <label className="glass-slider" key={key}>
      <span>{label}<output>{display(settings[key])}{unit}</output></span>
      <input type="range" aria-label={label} min={min} max={max} value={display(settings[key])}
        onChange={event => setGlass({ [key]: display(event.target.valueAsNumber) })}/>
    </label>;
  };

  return <section className="glass-settings" aria-labelledby="glass-settings-title">
    <div className="between">
      <div>
        <h3 id="glass-settings-title">Background &amp; Glass</h3>
        <p>{settings.material === 'liquid' ? 'Liquid Glass' : 'Frosted glass'} for {theme} mode</p>
      </div>
      <button type="button" className="secondary" onClick={() => setGlass(defaultGlass[theme])}>
        Reset {theme} glass
      </button>
    </div>
    <div className="glass-overview">
      <div className="glass-main-controls">
        <div className="glass-pickers glass-preset-fields">
          <label>Glass preset
            <select value={match?.[0] ?? 'Custom'} onChange={event => setGlass(glassPresets[event.target.value as keyof typeof glassPresets])}>
              {Object.keys(glassPresets).map(preset => <option key={preset}>{preset}</option>)}
              <option disabled>Custom</option>
            </select>
          </label>
          <label>Glass material
            <select value={settings.material} onChange={event => setGlass({ material: event.target.value === 'liquid' ? 'liquid' : 'frosted' })}>
              <option value="frosted">Frosted glass</option>
              <option value="liquid">Liquid Glass</option>
            </select>
          </label>
        </div>
        <div className="glass-sliders glass-main-sliders">{(['opacity', 'blur', 'shine'] as const).map(slider)}</div>
      </div>
      <div className="glass-preview" role="img" aria-label="Live preview of the glass navigation, selected tab, and study chart">
        <div className="glass-preview-sidebar">
          <span className="glass-preview-tab glass-selection"><LayoutDashboard size={16}/> <span>Analytics</span></span>
          <span className="glass-preview-tab"><NotebookPen size={16}/> <span>Planner</span></span>
          <span className="glass-preview-tab"><History size={16}/> <span>History</span></span>
        </div>
        <div className="glass-preview-card">
          <strong>Study time</strong>
          <div className="glass-preview-chart" aria-hidden="true">
            {[40, 64, 52, 82, 72, 100, 76].map((height, index) =>
              <span key={height} style={{ height: height + '%', background: index === 5 ? 'var(--study-week-extra)' : undefined }}/>,
            )}
          </div>
        </div>
      </div>
    </div>
    <details className="glass-advanced">
      <summary>Background colors</summary>
      <div className="glass-pickers glass-background-colors">
        {(['Start', 'Middle', 'End'] as const).map((label, index) =>
          <GlassColorInput key={theme + label} label={label} value={settings.colors[index]} onChange={color => {
            const colors: GlassSettings['colors'] = [...useAppearance.getState().preferences.glass[theme].colors];
            colors[index] = color;
            setGlass({ colors });
          }}/>,
        )}
      </div>
      <div className="glass-sliders">{(['angle', 'glow'] as const).map(slider)}</div>
    </details>
    <details className="glass-advanced">
      <summary>Depth &amp; performance</summary>
      <div className="glass-sliders">{(['border', 'shadow'] as const).map(slider)}</div>
      <label className="glass-performance">
        <input type="checkbox" checked={settings.performance} onChange={event => setGlass({ performance: event.target.checked })}/>
        Performance mode
      </label>
      <small className="muted">Limits blur to 6 px on the navigation and dialog backdrops.</small>
    </details>
  </section>;
}
