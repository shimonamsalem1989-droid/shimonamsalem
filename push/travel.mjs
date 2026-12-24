// זמן נסיעה ברכב בין שתי כתובות: OpenStreetMap (Nominatim) למיקום, ו-OSRM למסלול.
// החישוב בלי פקקים בזמן אמת, ולכן מוסיפים 20% ועוד 5 דקות.
const UA = {'User-Agent': 'amsalem-tasks-pwa/1.0', 'Accept-Language': 'he'};
export const pad = m => Math.round(m * 1.2) + 5;
export async function geo(q, f = fetch){
  const r = await f('https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=il&q=' + encodeURIComponent(q), {headers: UA});
  if (!r.ok) return null; const j = await r.json(); return j && j[0] ? [+j[0].lat, +j[0].lon] : null;
}
export async function travel(from, to, f = fetch){
  const a = await geo(from, f); if (!a) return null;
  await new Promise(r => setTimeout(r, 1100)); /* מדיניות Nominatim: בקשה אחת בשנייה */
  const b = await geo(to, f); if (!b) return null;
  const r = await f('https://router.project-osrm.org/route/v1/driving/' + a[1] + ',' + a[0] + ';' + b[1] + ',' + b[0] + '?overview=false', {headers: UA});
  if (!r.ok) return null; const j = await r.json(); const s = j && j.routes && j.routes[0] && j.routes[0].duration;
  return s > 0 ? pad(Math.round(s / 60)) : null;
}
