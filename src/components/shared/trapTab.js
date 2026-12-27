// Keeps the Tab key inside an open sheet, so Escape always closes it.
export function trapTab(event) {
  if (event.key !== 'Tab') return;
  const list = [...event.currentTarget.querySelectorAll('button:not([disabled])')],
    at = list.indexOf(document.activeElement),
    next = list[(at + (event.shiftKey ? -1 : 1) + list.length) % list.length];
  if (!next) return;
  event.preventDefault();
  next.focus();
}
