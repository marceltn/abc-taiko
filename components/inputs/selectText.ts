// Selects part of the text and scrolls the field to it, which browsers do not
// do by themselves.
export default function selectText(field: HTMLTextAreaElement, from: number, to: number) {
  field.focus({ preventScroll: true })
  field.setSelectionRange(from, to)

  // A copy that holds only the text up to the end of the selection is as tall
  // as the place of the selection.
  const copy = field.cloneNode() as HTMLTextAreaElement
  copy.removeAttribute('id')
  copy.setAttribute('aria-hidden', 'true')
  Object.assign(copy.style, {
    position: 'absolute',
    visibility: 'hidden',
    height: '0',
    width: `${field.offsetWidth}px`,
  })
  copy.value = field.value.slice(0, to)
  field.after(copy)
  const bottom = copy.scrollHeight
  copy.remove()

  field.scrollTop = bottom - field.clientHeight / 2
}
