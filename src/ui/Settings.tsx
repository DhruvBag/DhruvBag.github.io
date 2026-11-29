import type { Quality } from '../data/schema';
import { useGameStore } from '../store/useGameStore';

const QUALITIES: Array<{ value: Quality; label: string }> = [
  { value: 'auto', label: 'Auto' },
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Med' },
  { value: 'high', label: 'High' },
];

function Switch({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-3 rounded-md px-1 py-1.5 text-left text-sm focus-visible:outline-2 focus-visible:outline-white"
    >
      <span>{label}</span>
      <span
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? 'bg-primary' : 'bg-white/20'}`}
      >
        <span
          className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : ''}`}
        />
      </span>
    </button>
  );
}

/** Graphics, sound and minimap settings. Saved to localStorage by the store. */
export function Settings({ compact = false }: { compact?: boolean }) {
  const settings = useGameStore((s) => s.settings);
  const update = useGameStore((s) => s.updateSettings);

  return (
    <div className={compact ? 'space-y-3' : 'space-y-5'}>
      <fieldset>
        <legend className="mb-1.5 text-xs font-bold tracking-[0.2em] text-white/50 uppercase">
          Graphics
        </legend>
        <div className="grid grid-cols-4 gap-1 rounded-lg bg-white/10 p-1">
          {QUALITIES.map((q) => (
            <button
              key={q.value}
              type="button"
              aria-pressed={settings.quality === q.value}
              onClick={() => update({ quality: q.value })}
              className={`rounded-md px-2 py-1.5 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-white ${
                settings.quality === q.value
                  ? 'bg-white text-black'
                  : 'text-white/80 hover:bg-white/10'
              }`}
            >
              {q.label}
            </button>
          ))}
        </div>
      </fieldset>

      <div>
        <Switch label="Sound" checked={settings.sound} onChange={(sound) => update({ sound })} />
        <label className="flex items-center gap-3 px-1 py-1.5 text-sm">
          <span className="w-16 shrink-0">Volume</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={settings.volume}
            disabled={!settings.sound}
            onChange={(e) => update({ volume: Number(e.target.value) })}
            className="w-full accent-[var(--theme-primary)] disabled:opacity-40"
            aria-valuetext={`${Math.round(settings.volume * 100)}%`}
          />
          <span className="w-9 text-right text-white/60 tabular-nums">
            {Math.round(settings.volume * 100)}%
          </span>
        </label>
        <Switch
          label="Minimap rotates with camera"
          checked={settings.minimapRotate}
          onChange={(minimapRotate) => update({ minimapRotate })}
        />
      </div>
    </div>
  );
}
