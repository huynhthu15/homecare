/** Browsers word these messages in their own language; the app speaks Vietnamese. */
function messageFor(input: HTMLInputElement): string {
  const { valueMissing, typeMismatch, rangeUnderflow, rangeOverflow, stepMismatch, patternMismatch } = input.validity
  if (valueMissing) return 'Hãy điền mục này.'
  if (typeMismatch) return 'Email chưa đúng, ví dụ ten@gmail.com.'
  if (input.type === 'date' && (rangeUnderflow || rangeOverflow)) return 'Ngày này nằm ngoài khoảng cho phép.'
  if (rangeUnderflow) return `Nhập từ ${Number(input.min).toLocaleString('vi-VN')} trở lên.`
  if (rangeOverflow) return `Nhập không quá ${Number(input.max).toLocaleString('vi-VN')}.`
  if (stepMismatch) return `Nhập số tròn ${Number(input.step).toLocaleString('vi-VN')}.`
  return patternMismatch ? 'Nội dung chưa đúng dạng yêu cầu.' : 'Mục này chưa đúng.'
}

export function speakVietnameseInForms() {
  const clear = (event: Event) => (event.target as HTMLInputElement).setCustomValidity?.('')
  document.addEventListener('invalid', (event) => {
    const input = event.target as HTMLInputElement
    input.setCustomValidity('')
    input.setCustomValidity(messageFor(input))
  }, true)
  // Without this a corrected field would stay invalid for ever.
  document.addEventListener('input', clear, true)
  document.addEventListener('change', clear, true)
}
