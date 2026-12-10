// Sincronización: un pack de la bóveda → ficheros de configuración de cada IA.
// Siempre en dos pasos: planificar() calcula el antes/después de cada fichero sin tocar nada,
// aplicar() guarda copia de lo que había y escribe. deshacer() vuelve al estado anterior.
//
// Alcances:
//  - perfil (recomendado): todo va a la carpeta de trabajo del pack → la IA solo lo ve abierta en esa carpeta.
//  - global: a la configuración personal de cada IA.
// Cada instalación queda registrada (estado.instalados) para poder retirarla limpia o actualizarla.
import fs from 'node:fs';
import path from 'node:path';
import { ID_PLUGIN, analizar } from './plugins.mjs';
import { DESTINOS, especificacion, entradaMcp, tomlMcp } from './adapters.mjs';
import { parseFrontmatter, stringifyYaml } from './frontmatter.mjs';
import { scanItem, peorNivel, extrasSkill } from './scanner.mjs';

const SKILL_STD = ['name', 'description', 'license', 'compatibility', 'allowed-tools', 'metadata'];
const asList = (v) => (Array.isArray(v) ? v.map(String) : v === undefined || v === null || v === '' ? [] : [String(v)]);

function dentro(raiz, rel) {
  const abs = path.resolve(raiz, rel);
  if (abs !== path.resolve(raiz) && !abs.startsWith(path.resolve(raiz) + path.sep)) throw new Error(`ruta fuera del destino: ${rel}`);
  return abs;
}

const leer = (abs) => (fs.existsSync(abs) ? fs.readFileSync(abs, 'utf8') : null);

// [[nota|alias]] → alias ; [[nota]] → nota  (fuera de la bóveda los wikilinks no significan nada)
export const delinkear = (t) => String(t).replace(/\[\[([^\]|]+?)(?:#[^\]|]*)?(?:\|([^\]]+))?\]\]/g, (_, a, b) => b ?? a);

// SKILL.md normalizado al estándar: solo los campos que entiende cualquier cliente.
export function skillPortable(texto, slug, pack) {
  const { data, body } = parseFrontmatter(texto);
  const out = { name: slug, description: String(data.description ?? data.descripcion ?? '').slice(0, 1024) };
  for (const k of SKILL_STD) if (k !== 'name' && k !== 'description' && data[k] !== undefined) out[k] = data[k];
  out.metadata = { ...(typeof data.metadata === 'object' && data.metadata ? data.metadata : {}), gestionado_por: 'collie', pack };
  return `---\n${stringifyYaml(out)}---\n\n${delinkear(body).trim()}\n`;
}

export function bloque(texto, marcaIni, marcaFin, contenido) {
  const base = texto ?? '';
  const ini = base.indexOf(marcaIni);
  const fin = base.indexOf(marcaFin);
  const nuevo = contenido === null ? '' : `${marcaIni}\n${contenido.trim()}\n${marcaFin}`;
  if (ini !== -1 && fin > ini) {
    const antes = base.slice(0, ini);
    const despues = base.slice(fin + marcaFin.length);
    if (contenido === null) return (antes.replace(/\n+$/, '\n') + despues.replace(/^\n+/, '')).replace(/^\n+/, '');
    return antes + nuevo + despues;
  }
  if (contenido === null) return base;
  return (base && !base.endsWith('\n') ? base + '\n\n' : base ? base + '\n' : '') + nuevo + '\n';
}

export function cargarEstado(dir) {
  let e;
  try {
    e = JSON.parse(fs.readFileSync(path.join(dir, 'estado.json'), 'utf8'));
  } catch {
    e = {};
  }
  return { gestionados: {}, aplicaciones: [], instalados: {}, ...e };
}

function guardarEstado(dir, estado) {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'estado.json'), JSON.stringify(estado, null, 2));
}

export const claveInstalacion = (alcance, raiz, pack) => `${alcance}|${path.resolve(raiz)}|${pack}`;

export function detectarDestinos(home) {
  return Object.entries(DESTINOS).map(([id, d]) => ({
    id,
    nombre: d.nombre,
    fabricante: d.fabricante,
    instalado: d.detectar.some((p) => fs.existsSync(path.join(home, p))),
    soporta: { skills: !!d.global.skills, mcp: !!d.global.mcp, instrucciones: !!d.global.instrucciones, perfil: !!d.perfil },
    lanzar: d.lanzar ?? null,
    nota: d.global.nota ?? null,
  }));
}

/** Carpeta de trabajo de un perfil. `home` es la carpeta personal (o la de pruebas); `aislar` mete rutas absolutas dentro de ella. */
// Una carpeta pedida → ruta real. En modo pruebas (aislar) todo queda dentro de la carpeta de pruebas.
export function resolverCarpeta(c, home, { aislar = false } = {}) {
  c = String(c);
  if (c.startsWith('~')) return path.join(home, c.replace(/^~\/?/, ''));
  if (path.isAbsolute(c)) return aislar ? path.join(home, c.replace(/^\/+/, '').replace(/^[A-Za-z]:[\\/]/, '')) : c;
  return path.join(home, c);
}

export function carpetaPerfil(pack, home, opts = {}) {
  return resolverCarpeta(pack.data?.carpeta ? String(pack.data.carpeta) : `~/perfiles-ia/${pack.slug}`, home, opts);
}

export function alcanceDe(pack, pedido) {
  if (pedido === 'perfil' || pedido === 'global') return pedido;
  return pack.data?.alcance === 'global' ? 'global' : 'perfil';
}

// El conector de Collie, limitado a lo que ve este pack (sus piezas y sus fuentes).
function collieMcp(pack, alcance) {
  return {
    id: 'mcp/collie',
    tipo: 'mcp',
    slug: alcance === 'perfil' ? 'collie' : `collie-${pack.slug}`,
    titulo: `Collie (pack ${pack.titulo})`,
    descripcion: 'Bóveda y fuentes del pack, en solo lectura',
    texto: '',
    estado: 'activo',
    data: { transporte: 'stdio', command: 'node', args: ['{{COLLIE_DIR}}/src/mcp.mjs'], env_fijo: { COLLIE_PERFIL: pack.slug }, permisos: ['lectura'] },
  };
}

/**
 * @param {object} o
 * @param {string} o.home carpeta personal destino (real o de pruebas)
 * @param {'perfil'|'global'} [o.alcance]
 * @returns plan con { tipo:'instalar', cambios, avisos, seguridad, nivel, bloqueado, manifiesto, lanzar }
 */
export function planificar({ vault, packSlug, destinos, home, raiz: raizForzada, carpeta = null, plugins: catPlugins = null, alcance: alcancePedido, aislar = false, collieDir, estadoDir, secretos = {}, fuentes = null }) {
  const pack = vault.get(`pack/${packSlug}`);
  if (!pack) throw new Error(`no existe el pack ${packSlug}`);
  home = home ?? raizForzada;
  const alcance = alcanceDe(pack, alcancePedido);
  // `carpeta`: instalar el perfil en una carpeta de trabajo concreta en vez de en la suya por defecto.
  const raiz = alcance === 'perfil' ? (carpeta ? resolverCarpeta(carpeta, home, { aislar }) : carpetaPerfil(pack, home, { aislar })) : home;
  const ids = (destinos?.length ? destinos : pack.destinos).filter((d) => DESTINOS[d]);
  if (!ids.length) throw new Error('elige al menos un destino');
  const estado = cargarEstado(estadoDir);
  const clave = claveInstalacion(alcance, raiz, pack.slug);
  const previo = estado.instalados[clave] ?? null;
  const avisos = [];
  const piezas = { skill: [], mcp: [], metodologia: [], conocimiento: [] };

  for (const [tipo, refs] of Object.entries(pack.componentes)) {
    for (const ref of refs) {
      const it = vault.resolve(ref);
      if (!it || it.tipo !== tipo) {
        avisos.push(`El pack menciona «${ref}» (${tipo}) pero no está en la bóveda.`);
        continue;
      }
      if (it.estado === 'borrador') {
        avisos.push(`«${it.titulo}» es un borrador: apruébalo en la biblioteca para incluirlo.`);
        continue;
      }
      piezas[tipo].push(it);
    }
  }

  // Fuentes externas → se consultan a través del conector de Collie limitado al pack.
  const fuentesPack = asList(pack.data.fuentes);
  for (const f of fuentesPack) if (fuentes && !fuentes.get(f)) avisos.push(`El pack usa la fuente «${f}», que no está conectada (Fuentes → Añadir).`);
  if (fuentesPack.length || piezas.mcp.some((m) => m.slug === 'collie')) {
    piezas.mcp = piezas.mcp.filter((m) => m.slug !== 'collie');
    piezas.mcp.unshift(collieMcp(pack, alcance));
  }

  // Seguridad: se revisa todo lo que va a salir de la bóveda.
  const seguridad = Object.values(piezas)
    .flat()
    .filter((it) => it.ruta)
    .map((it) => {
      const extra = extrasSkill(vault, it);
      return { ...scanItem(it, extra), titulo: it.titulo, tipo: it.tipo };
    });
  const nivel = seguridad.reduce((a, s) => peorNivel(a, s.nivel), 'ok');

  const ficheros = new Map(); // ruta relativa → { destino, antes, despues, detalle[] }
  const manifiesto = { pack: pack.slug, titulo: pack.titulo, alcance, raiz, destinos: ids, ficheros: [], bloques: [], claves: [] };
  const tocar = (ruta, destino) => {
    if (!ficheros.has(ruta)) {
      const abs = dentro(raiz, ruta);
      const antes = leer(abs);
      ficheros.set(ruta, { ruta, destino, antes, despues: antes, detalle: [] });
    }
    return ficheros.get(ruta);
  };
  const ctx = { raiz, home, collieDir, secretos };
  const marca = (fmt) => (fmt === 'md' ? [`<!-- collie:inicio pack=${pack.slug} -->`, `<!-- collie:fin pack=${pack.slug} -->`] : [`# collie:inicio pack=${pack.slug}`, `# collie:fin pack=${pack.slug}`]);
  const gest = (ruta) => estado.gestionados[ruta] ?? [];
  const lanzar = [];

  for (const did of ids) {
    const D = DESTINOS[did];
    const S = especificacion(did, alcance);
    if (!S) {
      avisos.push(`${D.nombre}: no admite perfiles por carpeta; instálalo en global para usarlo.`);
      continue;
    }
    if (S.nota) avisos.push(`${D.nombre}: ${S.nota}`);
    if (alcance === 'perfil' && D.lanzar) lanzar.push({ destino: did, nombre: D.nombre, comando: `cd ${raiz.includes(' ') ? JSON.stringify(raiz) : raiz} && ${D.lanzar}` });

    // 1) Skills (y el conocimiento empaquetado como skill de referencia)
    if (S.skills) {
      for (const sk of piezas.skill) {
        for (const f of vault.skillFiles(sk.slug)) {
          const ruta = path.posix.join(S.skills, sk.slug, f.rel.split(path.sep).join('/'));
          const fx = tocar(ruta, did);
          fx.despues = f.rel === 'SKILL.md' ? skillPortable(sk.texto, sk.slug, pack.slug) : fs.readFileSync(f.abs, 'utf8');
          fx.detalle.push(`Skill «${sk.titulo}»`);
          manifiesto.ficheros.push(ruta);
        }
      }
      if (piezas.conocimiento.length) {
        const slug = `collie-conocimiento-${pack.slug}`.slice(0, 64);
        const indice = piezas.conocimiento.map((c) => `- **${c.titulo}** — ${c.descripcion || 'referencia'} → \`references/${c.slug}.md\``).join('\n');
        const rs = path.posix.join(S.skills, slug, 'SKILL.md');
        const sk = tocar(rs, did);
        sk.despues = `---\n${stringifyYaml({
          name: slug,
          description: `Conocimiento de referencia del pack ${pack.titulo}: ${piezas.conocimiento.map((c) => c.titulo).join(', ')}. Úsala cuando la tarea necesite este contexto.`.slice(0, 1024),
          metadata: { gestionado_por: 'collie', pack: pack.slug },
        })}---\n\n# Conocimiento · ${pack.titulo}\n\nLee solo el fichero que necesites (no los cargues todos):\n\n${indice}\n`;
        sk.detalle.push(`Conocimiento (${piezas.conocimiento.length} notas) como skill de referencia`);
        manifiesto.ficheros.push(rs);
        for (const c of piezas.conocimiento) {
          const rr = path.posix.join(S.skills, slug, 'references', `${c.slug}.md`);
          const r = tocar(rr, did);
          r.despues = `# ${c.titulo}\n\n${delinkear(c.cuerpo).trim()}\n`;
          r.detalle.push(`Referencia «${c.titulo}»`);
          manifiesto.ficheros.push(rr);
        }
      }
    } else if (piezas.skill.length || piezas.conocimiento.length) {
      avisos.push(`${D.nombre}: no admite skills por fichero.`);
    }

    // 2) Metodologías → bloque gestionado en el fichero de instrucciones (o regla propia en Cursor)
    const fuentesTxt = fuentesPack.length
      ? `\n\n## Fuentes de conocimiento\nEste perfil tiene acceso de solo lectura a: ${fuentesPack.join(', ')}. Antes de actuar, consulta lo relevante con las herramientas \`collie_buscar\` y \`collie_leer\` (la experiencia propia del usuario manda sobre el conocimiento general).`
      : '';
    if (S.instrucciones && (piezas.metodologia.length || fuentesTxt)) {
      const contenido = `# Metodología de trabajo · ${pack.titulo}\n_(Gestionado por Collie: edítalo en la bóveda, no aquí.)_\n\n` + piezas.metodologia.map((m) => `## ${m.titulo}\n\n${delinkear(m.cuerpo).trim()}`).join('\n\n') + fuentesTxt;
      const ruta = S.instrucciones.fichero.replace('{pack}', pack.slug);
      const fx = tocar(ruta, did);
      if (S.instrucciones.formato === 'mdc') {
        fx.despues = `---\n${stringifyYaml({ description: `Metodología del pack ${pack.titulo} (Collie)`, alwaysApply: true })}---\n\n${contenido.trim()}\n`;
        manifiesto.ficheros.push(ruta);
      } else {
        const [a, b] = marca('md');
        fx.despues = bloque(fx.despues, a, b, contenido);
        manifiesto.bloques.push({ ruta, ini: a, fin: b });
      }
      fx.detalle.push(`Metodología: ${piezas.metodologia.map((m) => m.titulo).join(', ') || 'fuentes'}`);
    } else if (!S.instrucciones && piezas.metodologia.length) {
      avisos.push(`${D.nombre}: sin fichero de instrucciones; las metodologías no se envían.`);
    }

    // 3) Conectores MCP
    if (S.mcp && piezas.mcp.length) {
      const fx = tocar(S.mcp.fichero, did);
      if (S.mcp.formato === 'json') {
        let obj = {};
        try {
          obj = fx.despues ? JSON.parse(fx.despues) : {};
        } catch {
          avisos.push(`${D.nombre}: ${S.mcp.fichero} no es JSON válido; no se toca.`);
          continue;
        }
        obj[S.mcp.clave] ??= {};
        for (const m of piezas.mcp) {
          const { entrada, faltan, transporte } = entradaMcp(did, m, ctx);
          if (S.mcp.soloStdio && transporte !== 'stdio') {
            avisos.push(`${D.nombre}: «${m.titulo}» es remoto; añádelo desde la app (Conectores).`);
            continue;
          }
          const prev = obj[S.mcp.clave][m.slug];
          if (prev && !gest(S.mcp.fichero).includes(m.slug) && JSON.stringify(prev) !== JSON.stringify(entrada)) {
            avisos.push(`${D.nombre}: ya existe un conector «${m.slug}» que no es de Collie; no se sobrescribe.`);
            continue;
          }
          obj[S.mcp.clave][m.slug] = entrada;
          fx.detalle.push(`Conector «${m.titulo}»`);
          manifiesto.claves.push({ ruta: S.mcp.fichero, clave: S.mcp.clave, nombre: m.slug });
          if (faltan.length) avisos.push(`${D.nombre} · «${m.titulo}»: falta el valor de ${faltan.join(', ')} (añádelo en Ajustes → Credenciales).`);
        }
        fx.despues = JSON.stringify(obj, null, 2) + '\n';
        fx.claves = piezas.mcp.map((m) => m.slug);
      } else if (S.mcp.formato === 'toml') {
        const [a, b] = marca('toml');
        const fuera = bloque(fx.despues, a, b, null);
        const partes = [];
        for (const m of piezas.mcp) {
          if (new RegExp(`^\\[mcp_servers\\.${m.slug}\\]`, 'm').test(fuera)) {
            avisos.push(`${D.nombre}: ya existe [mcp_servers.${m.slug}] fuera de Collie; no se sobrescribe.`);
            continue;
          }
          const { entrada, faltan } = entradaMcp(did, m, ctx);
          partes.push(tomlMcp(m.slug, entrada));
          fx.detalle.push(`Conector «${m.titulo}»`);
          if (faltan.length) avisos.push(`${D.nombre} · «${m.titulo}»: falta el valor de ${faltan.join(', ')}.`);
        }
        fx.despues = bloque(fx.despues, a, b, partes.length ? partes.join('\n') : null);
        if (partes.length) manifiesto.bloques.push({ ruta: S.mcp.fichero, ini: a, fin: b });
      }
    }

    // 4) Plugins de Claude Code: activos los del pack y, en un perfil aislado, apagados los globales que no sean suyos.
    const pluginsDelPack = asList(pack.data.plugins).filter((x) => ID_PLUGIN.test(x));
    const apagar = alcance === 'perfil' && pack.aislarPlugins !== false ? (catPlugins?.activosGlobal ?? []).filter((x) => !pluginsDelPack.includes(x)) : [];
    if (S.plugins && (pluginsDelPack.length || apagar.length)) {
      const ruta = S.plugins.fichero;
      const fx = tocar(ruta, did);
      let obj;
      try {
        obj = fx.despues ? JSON.parse(fx.despues) : {};
      } catch {
        avisos.push(`${D.nombre}: ${ruta} no es JSON válido; no se tocan los plugins.`);
        continue;
      }
      const nuestras = [];
      const poner = (clave, nombre, valor, texto) => {
        obj[clave] ??= {};
        const prev = obj[clave][nombre];
        if (prev !== undefined && JSON.stringify(prev) !== JSON.stringify(valor) && !gest(ruta).includes(nombre)) {
          avisos.push(`${D.nombre}: «${nombre}» ya está configurado a mano en ${ruta}; no se cambia.`);
          return;
        }
        obj[clave][nombre] = valor;
        if (texto) fx.detalle.push(texto);
        manifiesto.claves.push({ ruta, clave, nombre });
        nuestras.push(nombre);
      };
      for (const id of pluginsDelPack) poner('enabledPlugins', id, true, `Plugin «${id.split('@')[0]}»`);
      for (const id of apagar) poner('enabledPlugins', id, false, `Apaga «${id.split('@')[0]}» en este perfil`);
      for (const m of new Set(pluginsDelPack.map((id) => id.split('@')[1]))) {
        const src = catPlugins?.conocidos?.[m]?.source;
        // Los marketplaces de carpeta local no sirven en otra máquina: no se declaran.
        if (src && src.source !== 'directory') poner('extraKnownMarketplaces', m, { source: src }, null);
      }
      fx.despues = JSON.stringify(obj, null, 2) + '\n';
      fx.claves = nuestras;
    }
  }

  // Plugins del pack: revisión (informativa: un plugin no se bloquea, pero se avisa de lo que hace).
  const pluginsPack = asList(pack.data.plugins).filter((x) => ID_PLUGIN.test(x));
  for (const id of pluginsPack) {
    const info = catPlugins?.plugins?.find((x) => x.id === id);
    if (catPlugins && !info) {
      avisos.push(`El plugin «${id}» no está en tus marketplaces de Claude Code.`);
      continue;
    }
    if (info && !info.descargado) avisos.push(`El plugin «${info.nombre}» aún no está descargado: Collie lo descargará al abrir el perfil (o hazlo con «claude plugin install ${id}»).`);
    if (info?.local) {
      const a = analizar(info);
      if (a.revisable) seguridad.push({ id: `plugin/${id}`, titulo: `Plugin ${info.nombre}`, tipo: 'plugin', nivel: a.nivel === 'alto' ? 'medio' : a.nivel, hallazgos: a.hallazgos, hash: '', aceptados: 0, caducado: false });
    }
  }

  // Lo que instaló antes este pack y ya no forma parte de él → se retira.
  if (previo) {
    const nuevos = new Set(manifiesto.ficheros);
    for (const ruta of previo.ficheros ?? []) {
      if (nuevos.has(ruta) || ficheros.has(ruta)) continue;
      const antes = leer(dentro(raiz, ruta));
      if (antes !== null) ficheros.set(ruta, { ruta, destino: 'retirada', antes, despues: null, detalle: ['Ya no está en el pack'] });
    }
    const clavesNuevas = new Set(manifiesto.claves.map((c) => `${c.ruta}|${c.nombre}`));
    for (const c of previo.claves ?? []) {
      if (clavesNuevas.has(`${c.ruta}|${c.nombre}`)) continue;
      const fx = tocar(c.ruta, 'retirada');
      try {
        const obj = JSON.parse(fx.despues ?? '{}');
        if (obj[c.clave] && Object.hasOwn(obj[c.clave], c.nombre)) {
          delete obj[c.clave][c.nombre];
          fx.despues = JSON.stringify(obj, null, 2) + '\n';
          fx.detalle.push(`Quita «${c.nombre}» (ya no está en el pack)`);
        }
      } catch {
        /* fichero corrupto: no se toca */
      }
    }
  }

  return resultadoPlan('instalar', { pack, alcance, raiz, ids, ficheros, avisos, seguridad, nivel, manifiesto, clave, lanzar });
}

function resultadoPlan(tipo, { pack, alcance, raiz, ids, ficheros, avisos, seguridad = [], nivel = 'ok', manifiesto = null, clave, lanzar = [] }) {
  const cambios = [...ficheros.values()].map((f) => ({
    ...f,
    accion: f.despues === null ? 'borrar' : f.antes === null ? 'crear' : f.antes === f.despues ? 'sin cambios' : 'modificar',
  }));
  return {
    tipo,
    pack: { slug: pack.slug, titulo: pack.titulo },
    alcance,
    destinos: ids,
    nombres: Object.fromEntries(ids.map((i) => [i, DESTINOS[i]?.nombre ?? i]).concat([['retirada', 'Limpieza']])),
    raiz,
    clave,
    cambios,
    avisos,
    seguridad,
    nivel,
    bloqueado: nivel === 'alto',
    manifiesto,
    lanzar,
  };
}

/** Plan para quitar todo lo que instaló un pack (según su registro). */
export function planRetirada({ estadoDir, clave }) {
  const estado = cargarEstado(estadoDir);
  const m = estado.instalados[clave];
  if (!m) throw new Error('ese pack no está instalado ahí');
  const ficheros = new Map();
  const tocar = (ruta) => {
    if (!ficheros.has(ruta)) {
      const antes = leer(dentro(m.raiz, ruta));
      ficheros.set(ruta, { ruta, destino: 'retirada', antes, despues: antes, detalle: [] });
    }
    return ficheros.get(ruta);
  };
  for (const ruta of m.ficheros) {
    const fx = tocar(ruta);
    if (fx.antes !== null) {
      fx.despues = null;
      fx.detalle.push('Fichero del pack');
    }
  }
  for (const b of m.bloques) {
    const fx = tocar(b.ruta);
    if (fx.despues !== null) {
      fx.despues = bloque(fx.despues, b.ini, b.fin, null);
      fx.detalle.push('Bloque del pack');
    }
  }
  for (const c of m.claves) {
    const fx = tocar(c.ruta);
    try {
      const obj = JSON.parse(fx.despues ?? '{}');
      if (obj[c.clave] && Object.hasOwn(obj[c.clave], c.nombre)) {
        delete obj[c.clave][c.nombre];
        fx.despues = JSON.stringify(obj, null, 2) + '\n';
        fx.detalle.push(`«${c.nombre}»`);
      }
    } catch {
      /* no se toca */
    }
  }
  for (const [k, f] of ficheros) if (f.antes === null) ficheros.delete(k);
  return resultadoPlan('retirar', { pack: { slug: m.pack, titulo: m.titulo }, alcance: m.alcance, raiz: m.raiz, ids: m.destinos, ficheros, avisos: [], clave });
}

export function instalaciones(estadoDir) {
  return Object.entries(cargarEstado(estadoDir).instalados).map(([clave, m]) => ({ clave, pack: m.pack, titulo: m.titulo, alcance: m.alcance, raiz: m.raiz, destinos: m.destinos, fecha: m.fecha }));
}

function limpiarVacias(abs, raiz) {
  let d = path.dirname(abs);
  while (d.startsWith(path.resolve(raiz) + path.sep) && fs.existsSync(d) && fs.readdirSync(d).length === 0) {
    fs.rmdirSync(d);
    d = path.dirname(d);
  }
}

export function aplicar(plan, { estadoDir, forzar = false }) {
  if (plan.bloqueado && !forzar) throw new Error('El pack tiene piezas de riesgo alto: revísalas o fuerza la aplicación.');
  const estado = cargarEstado(estadoDir);
  const id = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14) + '-' + Math.random().toString(16).slice(2, 6);
  const copias = path.join(estadoDir, 'copias', id);
  const registro = {
    id, tipo: plan.tipo ?? 'instalar', pack: plan.pack.slug, titulo: plan.pack.titulo, alcance: plan.alcance, destinos: plan.destinos, raiz: plan.raiz,
    clave: plan.clave, fecha: new Date().toISOString(), ficheros: [], deshecha: false, manifiestoPrevio: plan.clave ? estado.instalados[plan.clave] ?? null : null,
  };
  // comprobación previa: nada ha cambiado desde que se planificó
  for (const c of plan.cambios) {
    if (c.accion === 'sin cambios') continue;
    if (leer(dentro(plan.raiz, c.ruta)) !== c.antes) throw new Error(`${c.ruta} cambió desde que se planificó: vuelve a previsualizar.`);
  }
  for (const c of plan.cambios) {
    if (c.accion === 'sin cambios') continue;
    const abs = dentro(plan.raiz, c.ruta);
    if (c.antes !== null) {
      const bk = path.join(copias, c.ruta);
      fs.mkdirSync(path.dirname(bk), { recursive: true });
      fs.writeFileSync(bk, c.antes);
    }
    if (c.despues === null) {
      fs.rmSync(abs, { force: true });
      limpiarVacias(abs, plan.raiz);
    } else {
      fs.mkdirSync(path.dirname(abs), { recursive: true });
      fs.writeFileSync(abs, c.despues);
    }
    registro.ficheros.push({ ruta: c.ruta, existia: c.antes !== null });
    if (c.claves) estado.gestionados[c.ruta] = [...new Set([...(estado.gestionados[c.ruta] ?? []), ...c.claves])];
  }
  if (plan.clave) {
    if (registro.tipo === 'instalar') estado.instalados[plan.clave] = { ...plan.manifiesto, fecha: registro.fecha };
    else delete estado.instalados[plan.clave];
  }
  estado.aplicaciones.unshift(registro);
  estado.aplicaciones = estado.aplicaciones.slice(0, 50);
  guardarEstado(estadoDir, estado);
  return registro;
}

export function deshacer(id, { estadoDir }) {
  const estado = cargarEstado(estadoDir);
  const reg = estado.aplicaciones.find((a) => a.id === id);
  if (!reg) throw new Error('aplicación no encontrada');
  if (reg.deshecha) throw new Error('ya estaba deshecha');
  const ultima = estado.aplicaciones.find((a) => !a.deshecha);
  if (ultima.id !== id) throw new Error('solo se puede deshacer la última aplicación (deshaz antes las más recientes)');
  for (const f of reg.ficheros) {
    const abs = dentro(reg.raiz, f.ruta);
    if (f.existia) {
      fs.mkdirSync(path.dirname(abs), { recursive: true });
      fs.writeFileSync(abs, fs.readFileSync(path.join(estadoDir, 'copias', id, f.ruta)));
    } else if (fs.existsSync(abs)) {
      fs.rmSync(abs);
      limpiarVacias(abs, reg.raiz);
    }
  }
  if (reg.clave) {
    if (reg.manifiestoPrevio) estado.instalados[reg.clave] = reg.manifiestoPrevio;
    else delete estado.instalados[reg.clave];
  }
  reg.deshecha = true;
  guardarEstado(estadoDir, estado);
  return reg;
}
