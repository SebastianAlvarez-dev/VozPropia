export const puntosCalibracion = [[12,12],[50,12],[88,12],[12,50],[50,50],[88,50],[12,88],[50,88],[88,88]];

export function objetivoMirada(point, now, hitTest) {
  if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y) || now - point.time > 700 || now < point.time) return null;
  const target = hitTest(point.x, point.y)?.closest?.('.communicator button, .communicator summary, .communicator input, .communicator textarea, .communicator select, .communicator a[href]');
  if (!target || target.disabled || target.getAttribute?.('aria-disabled') === 'true' || target.closest('[data-mirada-controles]') || !target.isConnected || !target.getClientRects().length || target.closest('[hidden], details:not([open])')) return null;
  return target;
}

export function estabilizarMirada(previous, target, now) {
  if (!target) return { target: previous.target, seen: previous.seen };
  if (target === previous.target) return { target, seen: now };
  if (previous.target && now - previous.seen < 250) return previous;
  return { target, seen: now };
}

export function esAtajoMirada(event) {
  if (event.key !== '-' || event.repeat || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey || event.isComposing) return false;
  return !event.target?.closest?.('input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="dialog"], dialog[open]');
}
