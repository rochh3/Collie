// Identidad visual de cada perfil: un color de una paleta corta y una «parcela» de curvas de nivel
// que se dibuja a partir de su nombre (siempre la misma para ese perfil, distinta para cada uno).

export const PALETA = {
  granate: { nombre: 'Granate', hex: '#8A3B32' },
  pizarra: { nombre: 'Pizarra', hex: '#3E5A73' },
  musgo: { nombre: 'Musgo', hex: '#4F6B3A' },
  ocre: { nombre: 'Ocre', hex: '#9A5518' },
  tinta: { nombre: 'Tinta', hex: '#4A463D' },
};
const CLAVES = Object.keys(PALETA);

function semilla(txt) {
  let h = 2166136261;
  for (let i = 0; i < txt.length; i++) {
    h ^= txt.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let a = h >>> 0;
  // mulberry32: rápido y suficiente para un dibujo
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Clave de la paleta del perfil: la que tenga guardada o, si no, una fija según su slug. */
export function colorDe(p) {
  if (p?.color && PALETA[p.color]) return p.color;
  return CLAVES[Math.floor(semilla(p?.slug ?? '')() * CLAVES.length)];
}
export const hexDe = (p) => PALETA[colorDe(p)].hex;

/** Trazado SVG (atributo d) de las curvas de nivel para un lienzo w×h. */
export function parcela(nombre, { w = 320, h = 300, n = 14 } = {}) {
  const r = semilla(String(nombre));
  const picos = [
    { x: w * (0.19 + r() * 0.62), y: h * (0.17 + r() * 0.66), paso: 16, n },
    { x: r() < 0.5 ? r() * w * 0.22 : w * (0.78 + r() * 0.22), y: r() * h, paso: 12, n: Math.max(2, Math.round(n / 3)) },
  ];
  let d = '';
  for (const pk of picos) {
    const f = [r() * 6.28, r() * 6.28, r() * 6.28, r() * 6.28];
    for (let k = 1; k <= pk.n; k++) {
      const base = k * pk.paso;
      for (let i = 0; i <= 72; i++) {
        const th = (i / 72) * Math.PI * 2;
        const rr = base * (1 + 0.2 * Math.sin(2 * th + f[0]) + 0.12 * Math.sin(3 * th + f[1] + k * 0.18) + 0.06 * Math.sin(5 * th + f[2] - k * 0.1) + 0.04 * Math.sin(7 * th + f[3]));
        d += `${i ? 'L' : 'M'}${(pk.x + rr * Math.cos(th) * 1.2).toFixed(1)} ${(pk.y + rr * Math.sin(th)).toFixed(1)}`;
      }
      d += 'Z';
    }
  }
  const { x, y } = picos[0];
  const cima = `M${(x - 4).toFixed(1)} ${y.toFixed(1)}H${(x + 4).toFixed(1)}M${x.toFixed(1)} ${(y - 4).toFixed(1)}V${(y + 4).toFixed(1)}`;
  return { d, cima };
}

/** SVG listo para insertar (solo números y colores de la paleta: no lleva texto del usuario). */
export function svgParcela(nombre, hex, { w = 320, h = 300 } = {}) {
  const { d } = parcela(nombre, { w, h });
  return `<svg class="parcela" aria-hidden="true" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice"><path d="${d}" fill="none" stroke="${hex}" stroke-width=".8" stroke-opacity=".15" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>`;
}
