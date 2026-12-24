/** Brings the first message of a form that was not accepted into view, with the control it is about focused. */
export const showFirstError = () =>
  requestAnimationFrame(() => {
    const alert = document.querySelector('main [role=alert]')
    if (!alert) return
    let group = alert.previousElementSibling
    while (group && group.tagName !== 'FIELDSET' && !group.matches('[aria-invalid=true]')) group = group.previousElementSibling
    const control = group?.matches('[aria-invalid=true]') ? group : group?.querySelector('input:not(:disabled)')
    if (control instanceof HTMLElement) control.focus({ preventScroll: true })
    alert.scrollIntoView({ block: 'center' })
  })
