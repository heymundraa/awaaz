import { VOICES } from '@/constants/voices';

export default function VoicePicker({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  return (
    <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Voice">
      {VOICES.map((voice, i) => (
        <button
          key={voice.id}
          type="button"
          role="radio"
          aria-checked={voice.id === value}
          title={voice.description}
          onClick={() => onChange(voice.id)}
          className="voice"
        >
          <span className="ball" style={{ '--hue': (210 + i * 37) % 360 } as React.CSSProperties} />
          {voice.name}
        </button>
      ))}
    </div>
  );
}
