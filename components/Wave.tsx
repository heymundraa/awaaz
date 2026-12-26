export default function Wave({ active }: { active: boolean }) {
  return (
    <div className={`wave ${active ? 'on' : ''}`} aria-hidden="true">
      {Array.from({ length: 41 }, (_, i) => {
        const height = 12 + Math.round(36 * Math.abs(Math.sin(i * 0.55) * Math.sin((i / 40) * Math.PI)));
        return <i key={i} style={{ height, animationDelay: `${-i * 0.09}s` }} />;
      })}
    </div>
  );
}
