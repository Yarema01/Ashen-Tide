/** Line icons on a 24 by 24 grid, drawn in the current text colour. */
const P: Record<string, string> = {
  longsword: '<path d="M19 3l-9.5 10.5M19 3l-1 4-7 7.5M6 13l5 5M8.5 15.5L4 20"/>',
  twin: '<path d="M4 4c3 1 6 5 8 9M20 4c-3 1-6 5-8 9M9 15l-4 5M15 15l4 5M7.5 13.5l3 3M16.5 13.5l-3 3"/>',
  great: '<path d="M20 3l-4 1L7 14l3 3 10-9zM5.5 12.5l6 6M8 16l-4.5 4.5"/>',
  flask: '<path d="M9 3h6M10 3v5l-4.5 8.5A3 3 0 0 0 8 21h8a3 3 0 0 0 2.5-4.5L14 8V3"/><path d="M7.5 15h9" />',
  vial: '<path d="M9 3h6M10 3v15a2 2 0 0 0 4 0V3M10 11h4"/>',
  ore: '<path d="M4 15l3-7 6-4 6 5 1 7-5 4H8zM7 8l5 4 7-3M12 12l-1 8"/>',
  shell: '<path d="M12 20C5 17 3 11 5 7c3-3 11-3 14 0 2 4 0 10-7 13zM12 20V5M12 20L7 6M12 20l5-14"/>',
  cloth: '<path d="M4 5c4 2 6-2 9 0s5 1 7 0v13c-3 2-5-1-8 0s-5 2-8 0zM4 11c4 2 6-2 9 0s5 1 7 0"/>',
  fang: '<path d="M7 4c5-1 9 0 11 2-1 6-4 12-10 15 2-6 1-12-1-17zM11 5c1 4 1 7 0 11"/>',
  wood: '<path d="M5 19L16 5l3 2.5L8 21zM10 13l-4-2M13 9l-1-5M15 12l4 1"/>',
  shard: '<path d="M12 2l5 8-3 12-6-7 1-8zM12 2l-1 12 3 8"/>',
  glass: '<path d="M6 4l12 2-2 12-9 2zM9 7l6 1M8 12l5 1"/>',
  heart: '<path d="M12 20C5 15 3 11 4 8c1-4 6-4 8 0 2-4 7-4 8 0 1 3-1 7-8 12z"/>',
  gold: '<circle cx="12" cy="12" r="8"/><path d="M12 7v10M9.5 9.5h4a1.6 1.6 0 0 1 0 3h-3a1.6 1.6 0 0 0 0 3h4"/>',
  key: '<circle cx="8" cy="8" r="4"/><path d="M11 11l9 9M17 17l2-2M14 14l2-2"/>',
  armor: '<path d="M8 3L4 6l2 5v9h12v-9l2-5-4-3c-1 3-7 3-8 0zM12 6v14"/>',
  fire: '<path d="M12 3c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 1-3-1-6 1-10z"/>',
  frost: '<path d="M12 3v18M4 7.5l16 9M20 7.5l-16 9M12 7l-2-2M12 7l2-2M12 17l-2 2M12 17l2 2"/>',
  poison: '<path d="M12 3c4 5 6 8 6 12a6 6 0 0 1-12 0c0-4 2-7 6-12zM9.5 14h.01M14.5 14h.01M10 18h4"/>',
  lightning: '<path d="M13 2L5 13h6l-1 9 9-12h-6z"/>',
  empty: '<circle cx="12" cy="12" r="5" stroke-dasharray="2 2.6"/>',
  lock: '<path d="M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3"/>',
  skull: '<path d="M6 16c-3-5-1-12 6-12s9 7 6 12l-2 1v3H8v-3zM9.5 11.5h.01M14.5 11.5h.01M12 14v2"/>',
  lamp: '<path d="M9 8h6l1 9H8zM10 5h4M12 3v2M8 20h8M12 11v3"/>',
  // skills
  keenEdge: '<path d="M18 3L8 14l2 2L21 6zM5 14l5 5M3 21l4-4"/>',
  flowingCombo: '<path d="M4 8c6-6 14-4 16 2M20 10l-1-4M20 10l-4-1M20 15c-4 6-12 6-16 1M4 16l4 1M4 16l1 4"/>',
  whirlwind: '<path d="M4 6h15a2.5 2.5 0 1 0-2.500-2.500M3 11h12M5 16h11a2.500 2.500 0 1 1-2.500 2.500M7 21h3"/>',
  cruelStrike: '<path d="M12 2l2.500 7H21l-5.500 4 2 7-5.500-4-5.500 4 2-7L3 9h6.500z"/>',
  momentum: '<path d="M4 18l5-5 3 3 8-9M20 7h-5M20 7v5"/>',
  executioner: '<path d="M6 21L17 4M11 6c4-4 9-2 9 3-3-1-6 0-7 2z"/>',
  steadyHands: '<path d="M5 12l7-9 7 9-7 9zM12 8v8M8 12h8"/>',
  ironStance: '<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/>',
  mendingCounter: '<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM12 8v8M8 12h8"/>',
  wardShell: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4"/>',
  unbroken: '<path d="M12 20C5 15 3 11 4 8c1-4 6-4 8 0 2-4 7-4 8 0 1 3-1 7-8 12zM12 8l-2 4h4l-2 4"/>',
  shockParry: '<path d="M12 9v6M9 12h6M6 6a8.500 8.500 0 0 0 0 12M18 6a8.500 8.500 0 0 1 0 12M3 4a12 12 0 0 0 0 16M21 4a12 12 0 0 1 0 16"/>',
  secondWind: '<path d="M12 21V9M12 9l-4 4M12 9l4 4M5 5c4-3 10-3 14 0"/>',
  waterDash: '<path d="M3 16c3-3 5 0 8-2s4-8 10-9c-2 3-1 5-4 7M3 20c4-2 7 1 11-2"/>',
  deepBreath: '<path d="M12 4v7M12 11c-1 5-3 9-6 9s-3-9 1-12M12 11c1 5 3 9 6 9s3-9-1-12"/>',
  waveSlash: '<path d="M5 20C3 11 9 4 20 4c-6 3-8 7-7 13M9 20c-1-5 1-9 4-11"/>',
  undertow: '<path d="M3 8c3-3 5-3 8 0s5 3 9 0M4 14h12M16 14l-3-3M16 14l-3 3M4 19h7"/>',
  slackTide: '<circle cx="12" cy="13" r="7"/><path d="M12 9v4l3 2M9 3h6"/>',
  timeSlow: '<path d="M7 3h10M7 21h10M8 3c0 5 8 6 8 9s-8 4-8 9M16 3c0 5-8 6-8 9s8 4 8 9"/>',
};

export function icon(name: string, size = 24): SVGSVGElement {
  const box = document.createElement('div');
  box.innerHTML = `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] ?? P.empty}</svg>`;
  return box.firstElementChild as SVGSVGElement;
}
