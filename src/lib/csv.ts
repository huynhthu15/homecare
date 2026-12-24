/** Spreadsheets run cells that start like a formula, so those are turned into text. */
const cell = (value: string | number) => {
  const text = typeof value === 'number' ? String(value) : value.replace(/^[=+\-@\t\r]/, (first) => `'${first}`)
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

export const toCsv = (rows: (string | number)[][]) => rows.map((row) => row.map(cell).join(',')).join('\r\n')

/** The byte order mark makes Excel read Vietnamese letters correctly. */
export function downloadCsv(name: string, rows: (string | number)[][]) {
  const url = URL.createObjectURL(new Blob([`\uFEFF${toCsv(rows)}`], { type: 'text/csv;charset=utf-8' }))
  const link = Object.assign(document.createElement('a'), { href: url, download: `${name}.csv` })
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
