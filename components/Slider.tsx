interface Props {
  label: string;
  hint: string;
  min: number;
  max: number;
  value: number;
  onChange: (value: number) => void;
}

export default function Slider({ label, hint, min, max, value, onChange }: Props) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between text-sm">
        <span className="font-medium text-slate-700 dark:text-slate-300">{label}</span>
        <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">{value.toFixed(2)}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={0.01}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="mt-2 w-full accent-indigo-500 cursor-pointer"
      />
      <span className="block text-xs text-slate-500 dark:text-slate-400">{hint}</span>
    </label>
  );
}
