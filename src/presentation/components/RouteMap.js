import { esc } from './util.js';
import { t } from '../i18n/index.js';
/** Offline schematic map (SVG). Positions are projected from real coordinates; lines are straight, not the real path. */
export function routeMapSvg(points, progress = null) {
  const lats = points.map((p) => p.lat), lons = points.map((p) => p.lon);
  const [minLat, maxLat, minLon, maxLon] = [Math.min(...lats) - 0.15, Math.max(...lats) + 0.15, Math.min(...lons) - 0.2, Math.max(...lons) + 0.2];
  const W = 320, H = 300; const k = Math.min((W - 40) / (maxLon - minLon), (H - 40) / (maxLat - minLat));
  const xy = (p) => [20 + (p.lon - minLon) * k + ((W - 40) - (maxLon - minLon) * k) / 2, 20 + (maxLat - p.lat) * k];
  const pts = points.map(xy); const path = pts.map((q) => q.join(',')).join(' ');
  let dot = '';
  if (progress != null) { // interpolate along polyline by length
    const segs = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1])); const total = segs.reduce((a, b) => a + b, 0);
    let d = Math.min(Math.max(progress, 0), 1) * total, i = 0; while (i < segs.length - 1 && d > segs[i]) { d -= segs[i]; i++; }
    const f = segs[i] ? d / segs[i] : 0; dot = `<circle id="route-dot" cx="${pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f}" cy="${pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f}" r="7" class="dot"/>`;
  }
  return `<svg viewBox="0 0 ${W} ${H}" class="map" role="img" aria-label="${esc(t('map'))}"><rect width="${W}" height="${H}" rx="14" class="map-bg"/>
   <polyline points="${path}" class="route"/>${points.map((p, i) => `<circle cx="${pts[i][0]}" cy="${pts[i][1]}" r="5" class="pt"/><text x="${pts[i][0] + 10}" y="${pts[i][1] + (i % 2 ? 18 : -8)}" class="lbl">${esc(p.name)}</text>`).join('')}${dot}</svg>`;
}
export const osmLink = (points) => { const c = points[0]; return `https://www.openstreetmap.org/?mlat=${c.lat}&mlon=${c.lon}#map=7/23/39.7`; };
