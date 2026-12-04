var started = performance.now()
try {
  var last = Number(localStorage.getItem('opennodes-splash-ms'))
  if (last >= 1500 && last <= 60000)
    el.style.setProperty('--opennodes-splash-ms', last + 'ms')
} catch (_) {}
el.remove = function () {
  if (el.classList.contains('is-done')) return
  try {
    localStorage.setItem(
      'opennodes-splash-ms',
      String(Math.round(performance.now() - started))
    )
  } catch (_) {}
  el.classList.add('is-done')
  setTimeout(function () {
    Element.prototype.remove.call(el)
  }, 640)
}
