// Drawings that stand in for the technician's photos, each in a "before" and an "after" state.

const wall = (clean) => (clean ? "#dbeafe" : "#d6cfc0");

function aircon(clean) {
  const slat = clean ? "#94a3b8" : "#6b5a3a";
  const dust = Array.from({ length: 34 }, (_, index) => {
    const [x, y, size] = [90 + ((index * 97) % 460), 130 + ((index * 53) % 130), 4 + (index % 5) * 3];
    return `<ellipse cx="${x}" cy="${y}" rx="${size}" ry="${size * 0.7}" fill="#6b4f1d" opacity="0.4"/>`;
  }).join("");
  const air = [180, 320, 460]
    .map((x) => `<path d="M${x} 325q-22 35 0 65t0 60" fill="none" stroke="#38bdf8" stroke-width="9" stroke-linecap="round"/>`)
    .join("");
  const slats = [185, 210, 235].map((y) => `<rect x="90" y="${y}" width="460" height="9" rx="4" fill="${slat}"/>`).join("");
  return `<rect x="60" y="110" width="520" height="185" rx="26" fill="${clean ? "#fff" : "#e7dfcd"}" stroke="${slat}" stroke-width="4"/>${slats}<rect x="90" y="262" width="460" height="14" rx="7" fill="#334155"/>${clean ? air : dust}`;
}

function tap(clean) {
  const metal = clean ? "#94a3b8" : "#a8a29e";
  const drops = [250, 300, 350].map((y) => `<path d="M400 ${y}q-14 22 0 32q14-10 0-32z" fill="#0ea5e9"/>`).join("");
  const puddle = '<ellipse cx="330" cy="420" rx="200" ry="22" fill="#7dd3fc"/>';
  return `<rect x="120" y="150" width="90" height="70" rx="12" fill="${metal}"/><path d="M200 185h150q50 0 50 45" fill="none" stroke="${metal}" stroke-width="38" stroke-linecap="round"/><rect x="270" y="95" width="70" height="22" rx="11" fill="#0369a1"/><rect x="297" y="110" width="16" height="60" fill="${metal}"/>${clean ? "" : drops + puddle}`;
}

function lock(clean) {
  const tilt = clean ? 0 : 14;
  return `<rect x="180" y="40" width="280" height="420" rx="8" fill="${clean ? "#b45309" : "#92400e"}"/><g transform="rotate(${tilt} 400 250)"><rect x="372" y="190" width="56" height="130" rx="14" fill="#e2e8f0"/><circle cx="400" cy="290" r="11" fill="#334155"/><rect x="300" y="212" width="100" height="20" rx="10" fill="#cbd5e1"/></g>${clean ? "" : '<path d="M330 360l40 30M350 340l30 60" stroke="#fde68a" stroke-width="6"/>'}`;
}

const drawings = { aircon, tap, lock };

export function samplePhoto(kind, clean) {
  const drawing = (drawings[kind] ?? aircon)(clean);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480" width="640" height="480"><rect width="640" height="480" fill="${wall(clean)}"/>${drawing}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
