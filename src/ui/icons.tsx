const P: Record<string, string> = {
  today: 'M4 19l5.5-8 3 4.2L15 12l5 7M9.5 6.5h.01', habits: 'M4 7l2 2 3-4M12 7h8M4 16l2 2 3-4M12 16h8', pillars: 'M4 20h16M5 8h14L12 4zM7 8v9M12 8v9M17 8v9', coach: 'M5 5h14v10h-8l-4 4v-4H5z', progress: 'M4 4v16h16M8 15l3.5-4 3 2.5L20 7',
  gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.8v4.4M9 14.8v4.4', plus: 'M12 5v14M5 12h14', check: 'M5 12.5l4.5 4.5L19 7.5', x: 'M6 6l12 12M18 6L6 18', back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 017 0v3',
  stoic: 'M6 20V9a6 6 0 0112 0v11M9 20v-6h6v6M4 20h16', physical: 'M3 12h2M19 12h2M5 8v8M8 6v12M16 6v12M19 8v8M8 12h8', alcohol: 'M8 3h8l-1 8a3 3 0 01-6 0zM12 14v6M9 20h6M5 4l14 15', sexual: 'M12 3c1 4 5 5.5 5 10.5A5 5 0 0112 19a5 5 0 01-5-5.5C7 11 9 10.5 9 8c1.5 1 2 2 2 3.500C12.5 9 12.5 6 12 3z',
  wealth: 'M4 20h16M6 20v-5M10.7 20V11M15.3 20v-7M20 20V6', creative: 'M9 18V6l10-2v12M9 18a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0zM19 16a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z', spirit: 'M12 3v18M7 8.500h10', core: 'M12 4l8 14H4z',
  play: 'M8 5l11 7-11 7z', pause: 'M8 5v14M16 5v14', share: 'M12 15V4M8 7.500L12 3.500l4 4M6 12H5v8h14v-8h-1',
}
export const Icon = ({ n }: { n: string }) => <svg className="i" viewBox="0 0 24 24" aria-hidden="true"><path d={P[n] ?? P.core} /></svg>
