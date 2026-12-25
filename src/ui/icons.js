// Small drawings for what a body does in its sleep.
const w = d => `<svg viewBox="0 0 48 48" aria-hidden="true">${d}</svg>`;
export const ICON = {
  drool: w('<path class="f" d="M6 14c6-5 12-5 18-1 6-4 12-4 18 1-5 7-11 10-18 10S11 21 6 14z"/><path class="g" d="M30 22c0 7 5 10 5 15a5.5 5.5 0 0 1-11 0c0-5 6-8 6-15z"/>'),
  itch: w('<path class="s" d="M10 36c6-3 8-12 6-20M20 40c6-4 9-13 7-23M30 41c6-4 8-12 7-21"/><circle class="g" cx="13" cy="10" r="3.5"/><circle class="g" cx="27" cy="10" r="2.5"/><circle class="g" cx="38" cy="13" r="3"/>'),
  walk: w('<circle class="f" cx="26" cy="9" r="5.500"/><path class="f" d="M20 16h11l5 20H15z"/><path class="s" d="M30 20l11-2M30 24l11 0M20 38l-3 6M30 38l4 6"/><path class="g" d="M20 6c1-6 11-6 12-1l7-2-5 5z"/>'),
  crumb: w('<path class="f" d="M12 30l4-13 11-5 10 8 1 13-10 6-12-2z"/><circle class="k" cx="21" cy="24" r="2"/><circle class="k" cx="29" cy="29" r="2"/><circle class="k" cx="28" cy="20" r="1.5"/><path class="s" d="M8 6l7 7M20 3l2 6M4 18l6 2"/>'),
  twitch: w('<path class="f" d="M9 10c10 0 14 4 15 12 1 6 5 8 12 8 4 0 5 7 0 8-12 1-20-2-22-12-1-6-3-8-7-8-3 0-2-8 2-8z"/><path class="s" d="M34 10l3 5-4 2 4 6M41 14l2 4"/>'),
  warm: w('<path class="f" d="M5 24c8-6 14 4 20-1s12-3 18 1v16H5z"/><path class="k2" d="M5 31c8-6 14 4 20-1s12-3 18 1"/><circle class="g" cx="24" cy="12" r="6"/>'),
  cold: w('<path class="f" d="M12 40V22c0-6 9-6 9 0v18zM26 40V20c0-6 10-6 10 0v20z"/><circle class="f" cx="13" cy="13" r="2.6"/><circle class="f" cx="19" cy="12" r="2.2"/><circle class="f" cx="28" cy="10.500" r="2.800"/><circle class="f" cx="35" cy="11" r="2.300"/><path class="s" d="M5 24l3 1M5 32h3M40 26l3-1M40 34h3"/>'),
  snore: w('<path class="s" d="M4 18h22c7 0 7-10 0-10M4 27h33c8 0 8 11 0 11M4 36h18"/><path class="g2" d="M33 13h9l-9 9h9"/>'),
  mumble: w('<path class="f" d="M7 9h34v22H24l-9 9v-9H7z"/><path class="k2" d="M14 17c3-4 5 4 8 0s5 4 8 0 4 2 5 0M14 24c3-3 5 3 8 0s4 2 6 0"/>'),
  bless: w('<path class="f" d="M24 4l5 13 14 1-11 9 4 14-12-8-12 8 4-14L5 18l14-1z"/><path class="k2" d="M18 22c1 1.500 3 1.500 4 0M27 22c1 1.500 3 1.500 4 0M20 28c2 2.500 6 2.500 8 0"/>'),
  hand: w('<path class="f" d="M14 4h14v14l8 2c4 1 4 6 0 6l-7-1 1 13c0 4-5 4-5 0l-1-10-1 12c0 4-5 4-5 0V29l-2 9c-1 4-5 3-5-1l2-14c-2-5-1-9 1-13z"/>'),
  night: w('<path class="f" d="M8 42V20C8 8 40 8 40 20v22l-6-5-5 5-5-5-5 5-5-5z"/><circle class="k" cx="18" cy="22" r="3.500"/><circle class="k" cx="30" cy="22" r="3.500"/><path class="k2" d="M17 31l3-2 3 2 3-2 3 2 3-2"/>'),
  hum: w('<path class="s" d="M17 36V10l20-4v25"/><circle class="f" cx="12.500" cy="36" r="5"/><circle class="f" cx="32.500" cy="31" r="5"/><path class="s" d="M17 17l20-4"/>'),
};
export const SNACK = {
  cheese: w('<path class="f" d="M5 30L30 9c8 2 12 9 13 21z"/><path class="g" d="M5 30h38v10H5z"/><circle class="k" cx="17" cy="35" r="2.500"/><circle class="k" cx="31" cy="22" r="3"/><circle class="k" cx="34" cy="36" r="2"/>'),
  milk: w('<path class="f" d="M13 8h22l-3 34H16z"/><path class="g" d="M14.200 20h19.600L32 40H16z"/><path class="s" d="M20 4c-2-2 2-3 0-5M28 4c-2-2 2-3 0-5"/>'),
  email: w('<rect class="f" x="5" y="11" width="38" height="27" rx="3"/><path class="k2" d="M6 13l18 14 18-14"/><circle class="r" cx="41" cy="11" r="6"/>'),
  curry: w('<path class="f" d="M5 22h38c0 11-8 18-19 18S5 33 5 22z"/><path class="g" d="M8 22c4-7 28-7 32 0z"/><path class="s" d="M17 11c-3-3 3-4 0-8M26 11c-3-3 3-4 0-8M34 13c-3-3 3-4 0-7"/>'),
  icecream: w('<path class="g" d="M14 24l10 21 10-21z"/><circle class="f" cx="17" cy="18" r="8"/><circle class="f" cx="31" cy="18" r="8"/><circle class="f" cx="24" cy="10" r="8"/>'),
  water: w('<path class="g" d="M24 4c8 12 14 18 14 26a14 14 0 0 1-28 0C10 22 16 16 24 4z"/><path class="s" d="M17 31c0 4 3 7 7 7"/>'),
  book: w('<path class="f" d="M5 10c7-3 13-2 19 2 6-4 12-5 19-2v28c-7-3-13-2-19 2-6-4-12-5-19-2z"/><path class="k2" d="M24 12v27M10 18c3-1 6-1 9 1M10 25c3-1 6-1 9 1M29 19c3-2 6-2 9-1M29 26c3-2 6-2 9-1"/>'),
};
// Twelve emblems for flags and faiths
export const EMBLEM = ['<circle r="7"/>', '<path d="M-8 4a8 8 0 0 1 16 0z"/>', '<path d="M0-9l8 15H-8z"/>', '<path d="M-9 0q9-10 18 0-9 10-18 0z"/>', '<path d="M-7-7H7V7H-7z" transform="rotate(45) scale(.85)"/>', '<path d="M-2-9h4v7h7v4H2v7h-4V2h-7v-4h7z"/>', '<path d="M4-8a8.500 8.500 0 1 0 0 16A7 7 0 1 1 4-8z"/>', '<path d="M-8-6h16v4H-8zM-8 2h16v4H-8z"/>', '<path d="M0-9l2.500 6 6.500.500-5 4.200L5.600 8 0 4.500-5.600 8-4 1.700l-5-4.200L-2.500-3z"/>', '<path d="M-8 6C-8-8 8-8 8 6l-4-3-4 3-4-3z"/>', '<path d="M0 8c-9-6-9-13-4-14 2 0 4 2 4 4 0-2 2-4 4-4 5 1 5 8-4 14z"/>', '<path d="M-8 0a4 4 0 1 1 8 0 4 4 0 1 0 8 0" fill="none" stroke="currentColor" stroke-width="3.500"/>'];
export const badge = (hue, sym, round, size = 26) => `<svg class="badge" width="${size}" height="${size}" viewBox="-16 -16 32 32" aria-hidden="true">${round ? `<circle r="15" fill="hsl(${hue} 46% 46%)"/>` : `<path d="M-14-14H14V6Q0 16-14 6z" fill="hsl(${hue} 50% 46%)"/><path d="M-14-14H14v6H-14z" fill="hsl(${(hue + 160) % 360} 50% 62%)"/>`}<g fill="#fffaf0" color="#fffaf0" transform="translate(0 ${round ? 0 : 1}) scale(.82)">${EMBLEM[sym % 12]}</g></svg>`;
