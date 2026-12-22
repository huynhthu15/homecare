/** A drawn air conditioner, before and after cleaning, standing in for the technician's photos. */
export function demoPhoto(clean: boolean) {
  const wall = clean ? '#dbeafe' : '#d6cfc0'
  const body = clean ? '#ffffff' : '#e7dfcd'
  const slat = clean ? '#94a3b8' : '#6b5a3a'
  const dust = Array.from({ length: 34 }, (_, index) => {
    const [x, y, size] = [90 + ((index * 97) % 460), 130 + ((index * 53) % 130), 4 + (index % 5) * 3]
    return `<ellipse cx="${x}" cy="${y}" rx="${size}" ry="${size * 0.7}" fill="#6b4f1d" opacity="0.4"/>`
  }).join('')
  const air = [180, 320, 460]
    .map((x) => `<path d="M${x} 325q-22 35 0 65t0 60" fill="none" stroke="#38bdf8" stroke-width="9" stroke-linecap="round"/>`)
    .join('')
  const slats = [185, 210, 235].map((y) => `<rect x="90" y="${y}" width="460" height="9" rx="4" fill="${slat}"/>`).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480" width="640" height="480"><rect width="640" height="480" fill="${wall}"/><rect x="60" y="110" width="520" height="185" rx="26" fill="${body}" stroke="${slat}" stroke-width="4"/>${slats}<rect x="90" y="262" width="460" height="14" rx="7" fill="#334155"/>${clean ? air : dust}</svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}
