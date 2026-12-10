// Clasificación de skills en categorías GENERALES (Seguridad, Ofimática, Programación…) para poder navegar
// bibliotecas grandes. Dentro de una categoría puede haber un subgrupo (p. ej. Seguridad › Reconocimiento).
// Automática (por nombre y descripción) y corregible a mano: las correcciones se guardan fuera de la
// skill (.collie/categorias.json) para no reescribir SKILL.md ajenos.
import fs from 'node:fs';
import path from 'node:path';

export const AREAS = [
  { id: 'seguridad', nombre: 'Seguridad', icono: 'shield' },
  { id: 'ofimatica', nombre: 'Ofimática', icono: 'briefcase' },
  { id: 'programacion', nombre: 'Programación', icono: 'code' },
  { id: 'datos', nombre: 'Datos y análisis', icono: 'graph' },
  { id: 'cloud', nombre: 'Cloud y sistemas', icono: 'globe' },
  { id: 'contenido', nombre: 'Escritura y contenido', icono: 'edit' },
  { id: 'investigacion', nombre: 'Investigación y aprendizaje', icono: 'book' },
  { id: 'otras', nombre: 'Otras', icono: 'sparkles' },
];

// Palabras clave por categoría general. Gana la que más encaja (el nombre pesa más que la descripción).
const CLAVES = {
  seguridad: /\b(hunt|pentest|vulnerab|exploit|osint|recon|red.?team|bug.?bount|xss|sqli|ssrf|idor|cve|malware|forens|seguridad|security|attack|ataque|payload|bypass|injection|inyecci|phishing|threat|amenaza|offensive|ofensiv|scope|triage|iam\b|privesc|privilege|evidenc|engagement)/g,
  ofimatica: /\b(correo|email|e-mail|acta|documento|document|hoja|excel|word|powerpoint|presentaci|spreadsheet|resum|redact|pdf|calendario|reuni[oó]n|meeting|oficina|office|factura)/g,
  programacion: /\b(c[oó]digo|code|program|refactor|test|git|debug|commit|frontend|backend|typescript|python|javascript|compil)/g,
  datos: /\b(datos|data|an[aá]lisis|analytics|csv|dashboard|estad[ií]stic|m[eé]trica)/g,
  cloud: /\b(cloud|aws|azure|gcp|kubernetes|docker|terraform|migraci|arquitectur|infraestructur|servidor|devops|sistemas)/g,
  contenido: /\b(escrit|blog|marketing|dise[nñ]o|design|imagen|image|v[ií]deo|copy|redes sociales|social media|traduc)/g,
  investigacion: /\b(research|investiga|aprend|estudi|paper|curso|tutor|learn)/g,
};

// Subgrupos dentro de Seguridad (primera regla que encaja; nombre antes que descripción).
const SUB_SEGURIDAD = [
  ['Reconocimiento', /\b(recon|osint|scope|subdomain|supply.?chain|dork)/],
  ['Informes y triaje', /\b(report|triage|triaje|validat|evidenc|cvss|hygiene)/],
  ['Móvil', /\b(apk|android|ios|mobile|m[oó]vil)/],
  ['Web3', /\b(web3|solidity|coin|defi|blockchain|smart.?contract)/],
  ['Metodología', /\b(methodology|metodolog|bug.?bounty|dispatch|mindset|toolkit|arsenal|revisi[oó]n)/],
  ['Red team e infraestructura', /\b(vpn|m365|entra|okta|vcenter|vmware|active.?directory|ir.?detection|red.?team|enterprise|cloud|iam\b|k8s|kubernetes|cicd)/],
];

const norm = (s) => String(s ?? '').toLowerCase().replace(/[-_]/g, ' ');
const cuenta = (re, t) => (t.match(re) ?? []).length;

function subSeguridad(nombre, desc) {
  for (const [sub, re] of SUB_SEGURIDAD) if (re.test(nombre)) return sub;
  if (/^hunt /.test(nombre)) return 'Vulnerabilidades web';
  for (const [sub, re] of SUB_SEGURIDAD) if (re.test(desc)) return sub;
  return 'Vulnerabilidades web';
}

/** Clasificación automática de una skill: { area, categoria|null } */
export function clasificar(it) {
  const nombre = norm(`${it.slug ?? ''} ${it.titulo ?? ''}`);
  const desc = norm(it.descripcion);
  // Las skills de hunting son de seguridad aunque hablen de cloud, APIs o frameworks.
  if (/^hunt /.test(nombre)) return { area: 'seguridad', categoria: subSeguridad(nombre, desc) };
  let mejor = 'otras';
  let puntos = 0;
  for (const a of AREAS) {
    const re = CLAVES[a.id];
    if (!re) continue;
    const p = cuenta(re, nombre) * 3 + cuenta(re, desc);
    if (p > puntos) [mejor, puntos] = [a.id, p];
  }
  return { area: mejor, categoria: mejor === 'seguridad' ? subSeguridad(nombre, desc) : null };
}

export class Categorias {
  constructor(fichero) {
    this.fichero = fichero;
  }
  manuales() {
    try {
      return JSON.parse(fs.readFileSync(this.fichero, 'utf8'));
    } catch {
      return {};
    }
  }
  /** { area, categoria, manual } con la corrección manual si la hay. */
  de(it) {
    const m = this.manuales()[it.id];
    if (m && AREAS.some((a) => a.id === m.area)) return { area: m.area, categoria: m.categoria || null, manual: true };
    return { ...clasificar(it), manual: false };
  }
  fijar(id, area, categoria) {
    if (!/^skill\/[a-z0-9-]+$/.test(id)) throw new Error('solo se pueden clasificar skills');
    const l = this.manuales();
    if (!area) delete l[id];
    else {
      if (!AREAS.some((a) => a.id === area)) throw new Error('categoría no válida');
      const c = String(categoria ?? '').trim().slice(0, 60);
      l[id] = { area, ...(c ? { categoria: c } : {}) };
    }
    fs.mkdirSync(path.dirname(this.fichero), { recursive: true });
    fs.writeFileSync(this.fichero, JSON.stringify(l, null, 2));
  }
}
