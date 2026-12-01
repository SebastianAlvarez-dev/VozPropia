export const puntosCalibracion = [[12,12],[50,12],[88,12],[12,50],[50,50],[88,50],[12,88],[50,88],[88,88]];

export function objetivoMirada(point, now, hitTest) {
  if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y) || now - point.time > 700 || now < point.time) return null;
  const target = hitTest(point.x, point.y)?.closest?.('[data-barrido="true"]');
  if (!target || target.disabled || !target.isConnected || !target.getClientRects().length || target.closest('[hidden], details:not([open])')) return null;
  return target;
}
