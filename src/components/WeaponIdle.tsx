// Anchors in the sprite's centred 128px square, independent of slot orientation.
const flames: Record<string, [number, number][]> = {
  "burning-sword": [[54, 75], [85, 42]],
  "burning-blade": [[84, 43], [103, 27]],
  "blazing-spear": [[101, 26]],
  "burning-torch": [[94, 34], [101, 29]],
  "magic-torch": [[83, 39]],
  "staff-of-fire": [[76, 44], [91, 31]],
  torch: [[79, 36], [88, 30]],
};

export default function WeaponIdle({ id, x, y }: { id: string; x: number; y: number }) {
  const tips = flames[id];
  if (!tips && id !== "frostbite" && id !== "lightning-staff") return null;
  // Offset copies in adjacent slots without timers or random values on render.
  const delay = -((x * 0.57 + y * 0.83) % 4);
  return (
    <svg className="weapon-idle" viewBox="0 0 128 128" aria-hidden="true" focusable="false">
      {tips?.map(([px, py], i) => (
        <g key={i} transform={`translate(${px} ${py})`} fill={id === "magic-torch" ? "#C77DFF" : "#FF873E"}>
          <g className="idle-flame" style={{ animationDelay: `${delay - i * 0.71}s` }}>
            <path d="M-5 0v-9h3v-9h4v6h3V0Z" />
            <path fill="#FFF1CF" d="M-2 0v-7h4v7Z" />
          </g>
        </g>
      ))}
      {id === "frostbite" && (
        <path className="idle-glint" style={{ animationDelay: `${delay}s` }} fill="#FFF1CF"
          d="M92 14l2 9 8 2-8 2-2 9-2-9-8-2 8-2Z" />
      )}
      {id === "lightning-staff" && (
        <path className="idle-glint" style={{ animationDelay: `${delay}s` }} fill="#C5FAFF"
          d="M115 7l-10 10 5 4-13 10 7-10-6-4Z" />
      )}
    </svg>
  );
}
