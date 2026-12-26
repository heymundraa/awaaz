interface Props {
  label: string;
  hint: string;
  min: number;
  max: number;
  value: number;
  onChange: (value: number) => void;
}

export default function Fader({ label, hint, min, max, value, onChange }: Props) {
  return (
    <label className="fader" title={hint}>
      <output>{value.toFixed(2)}</output>
      <input type="range" min={min} max={max} step={0.01} value={value} onChange={(e) => onChange(Number(e.target.value))} />
      <span>{label}</span>
    </label>
  );
}
