// Lanzador: abre la IA elegida (terminal o editor) YA dentro de la carpeta del perfil.
//
// Seguridad: nunca se construye una línea de shell con datos del usuario.
//  - Editores: la carpeta va como argumento (spawn sin shell).
//  - Terminales: Collie escribe un guion temporal (.collie/lanzar, permisos 700) con la carpeta y la
//    primera petición entre comillas simples bien escapadas, y la terminal solo recibe la ruta de ese guion.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { ID_PLUGIN } from './plugins.mjs';

export const APPS = {
  'claude-terminal': { nombre: 'Claude Code', sub: 'en la terminal', destino: 'claude-code', tipo: 'terminal', binario: 'claude', comando: 'claude', prompt: (p) => [p], icono: 'terminal' },
  'vscode-claude': { nombre: 'VS Code', sub: 'con la extensión de Claude', destino: 'claude-code', tipo: 'editor', binario: 'code', icono: 'code', nota: 'Abre el panel de Claude en VS Code (icono ✱ de la barra lateral).' },
  cursor: { nombre: 'Cursor', sub: 'editor con IA', destino: 'cursor', tipo: 'editor', binario: 'cursor', icono: 'code' },
  'codex-terminal': { nombre: 'Codex', sub: 'en la terminal', destino: 'codex', tipo: 'terminal', binario: 'codex', comando: 'codex', prompt: (p) => [p], icono: 'terminal' },
  'gemini-terminal': { nombre: 'Gemini CLI', sub: 'en la terminal', destino: 'gemini-cli', tipo: 'terminal', binario: 'gemini', comando: 'gemini', prompt: (p) => ['-i', p], icono: 'terminal' },
};

export function entorno() {
  if (process.env.WSL_DISTRO_NAME || /microsoft/i.test(os.release())) return 'wsl';
  if (process.platform === 'darwin') return 'mac';
  if (process.platform === 'win32') return 'windows';
  return 'linux';
}

// Qué programas hay (con el PATH de una shell de login, que es donde suelen estar claude/code).
let cacheBin = null;
const TERMINALES = { wsl: ['wt.exe', 'cmd.exe'], linux: ['x-terminal-emulator', 'gnome-terminal', 'konsole', 'xterm'], mac: ['open'], windows: [] };
export function binarios({ refrescar = false } = {}) {
  if (cacheBin && !refrescar && Date.now() - cacheBin.ts < 60_000) return cacheBin.mapa;
  const nombres = [...new Set([...Object.values(APPS).map((a) => a.binario), ...(TERMINALES[entorno()] ?? [])])];
  const mapa = {};
  if (entorno() !== 'windows') {
    // Los nombres son constantes de este fichero: no hay datos del usuario en la orden.
    const r = spawnSync('bash', ['-lic', `for b in ${nombres.join(' ')}; do p=$(type -P "$b" 2>/dev/null) && echo "@@$b=$p"; done`], { encoding: 'utf8', timeout: 10_000 });
    for (const l of String(r.stdout ?? '').split('\n')) {
      const m = l.match(/^@@([^=]+)=(\/.+)$/);
      if (m) mapa[m[1]] = m[2].trim();
    }
  }
  cacheBin = { ts: Date.now(), mapa };
  return mapa;
}

export function appsDisponibles() {
  const b = binarios();
  const env = entorno();
  const hayTerminal = env === 'mac' || (TERMINALES[env] ?? []).some((t) => b[t]);
  return Object.entries(APPS).map(([id, a]) => ({
    id,
    nombre: a.nombre,
    sub: a.sub,
    destino: a.destino,
    tipo: a.tipo,
    icono: a.icono,
    nota: a.nota ?? null,
    disponible: !!b[a.binario] && (a.tipo !== 'terminal' || hayTerminal),
    motivo: !b[a.binario] ? `No encuentro «${a.binario}» en este equipo` : a.tipo === 'terminal' && !hayTerminal ? 'No encuentro una terminal que abrir' : null,
  }));
}

// Carpetas que se pueden elegir: dentro de tu carpeta personal o de discos montados (/mnt/c…).
export function raicesPermitidas() {
  const r = [os.homedir()];
  if (entorno() === 'wsl' && fs.existsSync('/mnt')) {
    for (const d of fs.readdirSync('/mnt')) if (/^[a-z]$/.test(d)) r.push(`/mnt/${d}`);
  }
  return r;
}

export function normalizarCarpeta(entrada) {
  let c = String(entrada ?? '').trim();
  if (!c) throw new Error('indica una carpeta');
  if (/[\0\r\n]/.test(c)) throw new Error('la ruta tiene caracteres no válidos');
  // Rutas de Windows pegadas tal cual (C:\Users\…) → /mnt/c/Users/…
  const win = c.match(/^([A-Za-z]):[\\/](.*)$/);
  if (win && entorno() === 'wsl') c = `/mnt/${win[1].toLowerCase()}/${win[2].replace(/\\/g, '/')}`;
  if (c.startsWith('~')) c = path.join(os.homedir(), c.slice(1));
  if (!path.isAbsolute(c)) throw new Error('la carpeta debe ser una ruta completa (p. ej. ~/bugbounty/objetivo)');
  c = path.resolve(c);
  if (!raicesPermitidas().some((r) => c === r || c.startsWith(r + path.sep))) throw new Error('solo se pueden usar carpetas dentro de tu carpeta personal o de un disco (/mnt/…)');
  return c;
}

// Explorador de carpetas (solo nombres de subcarpetas, nunca contenido de ficheros).
export function listarCarpetas(ruta) {
  const c = ruta ? normalizarCarpeta(ruta) : os.homedir();
  let carpetas = [];
  try {
    carpetas = fs
      .readdirSync(c, { withFileTypes: true })
      .filter((e) => (e.isDirectory() || e.isSymbolicLink()) && !e.name.startsWith('.') && !['node_modules', '$RECYCLE.BIN', 'System Volume Information'].includes(e.name))
      .map((e) => e.name)
      .sort((a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' }))
      .slice(0, 400);
  } catch {
    throw new Error('no puedo abrir esa carpeta');
  }
  const padre = path.dirname(c);
  const raices = raicesPermitidas();
  return { ruta: c, padre: padre !== c && raices.some((r) => padre === r || padre.startsWith(r + path.sep)) ? padre : null, carpetas, raices };
}

const sq = (s) => `'${String(s).replace(/'/g, `'\\''`)}'`;
export const limpiarPrompt = (p) => String(p ?? '').replace(/[\0-\x08\x0b-\x1f\x7f]/g, ' ').trim().slice(0, 2000);
const limpiarTitulo = (t) => String(t ?? 'Collie').replace(/[^\p{L}\p{N} ·._-]/gu, '').slice(0, 60) || 'Collie';

/** Guion bash que entra en la carpeta y arranca la IA (con la primera petición, si la hay). */
export function guion(appId, carpeta, { prompt = '', titulo = 'Collie', instalarPlugins = [] } = {}) {
  const a = APPS[appId];
  // Plugins pendientes de descargar: se instalan en esta carpeta, a la vista del usuario (puede tener que confirmar).
  const pl = a.destino === 'claude-code' ? instalarPlugins.filter((id) => ID_PLUGIN.test(id)) : [];
  const descargas = pl.length ? [`echo ${sq(`Descargando plugins del perfil: ${pl.join(', ')}`)}`, ...pl.map((id) => `command claude plugin install ${sq(id)} -s project || echo ${sq(`No se pudo instalar ${id}`)}`)] : [];
  const p = limpiarPrompt(prompt);
  const orden = [a.comando, ...(p && a.prompt ? a.prompt(p) : []).map(sq)].join(' ');
  return [
    '#!/usr/bin/env bash',
    '# Generado por Collie: se borra solo al ejecutarse.',
    'rm -f -- "${BASH_SOURCE[0]}"',
    `printf '\\033]0;%s\\007' ${sq(limpiarTitulo(titulo))}`,
    `cd -- ${sq(carpeta)} || { echo 'No puedo entrar en la carpeta'; exec bash -il; }`,
    `echo ${sq(`Perfil «${limpiarTitulo(titulo)}» · ${carpeta}`)}`,
    ...descargas,
    orden,
    'exec bash -il',
    '',
  ].join('\n');
}

/**
 * Abre el programa. Devuelve qué se ha hecho (y con `simular` no ejecuta nada: para pruebas).
 * @returns {{ metodo: string, programa: string, args: string[], guion?: string }}
 */
export function lanzar(appId, carpeta, { prompt = '', titulo = 'Collie', dirGuiones, simular = false, instalarPlugins = [] } = {}) {
  const a = APPS[appId];
  if (!a) throw new Error('programa no válido');
  const b = simular ? { [a.binario]: `/usr/bin/${a.binario}`, 'wt.exe': '/mnt/c/wt.exe' } : binarios();
  const env = entorno();
  let programa;
  let args;
  let fichero = null;
  let opciones = { detached: true, stdio: 'ignore' };

  if (a.tipo === 'editor') {
    if (!b[a.binario]) throw new Error(`No encuentro ${a.nombre} («${a.binario}») en este equipo`);
    programa = b[a.binario];
    args = [carpeta];
    // Editor: no hay terminal a la vista, así que los plugins pendientes se descargan antes, sin preguntas.
    if (!simular && a.destino === 'claude-code' && b.claude) {
      for (const id of instalarPlugins.filter((x) => ID_PLUGIN.test(x))) spawnSync(b.claude, ['plugin', 'install', id, '-s', 'project'], { cwd: carpeta, timeout: 180_000, stdio: 'ignore' });
    }
  } else {
    if (!simular && !b[a.binario]) throw new Error(`No encuentro ${a.nombre} («${a.binario}») en este equipo`);
    fs.mkdirSync(dirGuiones, { recursive: true, mode: 0o700 });
    fichero = path.join(dirGuiones, `${crypto.randomUUID()}${env === 'mac' ? '.command' : '.sh'}`);
    if (/\s/.test(fichero)) throw new Error('la carpeta de Collie no puede tener espacios para lanzar terminales');
    fs.writeFileSync(fichero, guion(appId, carpeta, { prompt, titulo, instalarPlugins }), { mode: 0o700 });
    if (env === 'wsl') {
      const distro = process.env.WSL_DISTRO_NAME || 'Ubuntu';
      if (!/^[\w.-]+$/.test(distro)) throw new Error('nombre de distribución WSL inesperado');
      opciones = { ...opciones, cwd: fs.existsSync('/mnt/c') ? '/mnt/c' : undefined };
      if (b['wt.exe']) {
        programa = b['wt.exe'];
        args = ['new-tab', '--title', limpiarTitulo(titulo), 'wsl.exe', '-d', distro, '--', 'bash', '-li', fichero];
      } else {
        programa = 'cmd.exe';
        args = ['/c', 'start', 'Collie IA', 'wsl.exe', '-d', distro, '--', 'bash', '-li', fichero];
      }
    } else if (env === 'mac') {
      programa = 'open';
      args = ['-a', 'Terminal', fichero];
    } else if (env === 'linux') {
      const t = ['x-terminal-emulator', 'gnome-terminal', 'konsole', 'xterm'].find((x) => b[x]);
      if (!t) throw new Error('No encuentro una terminal que abrir');
      programa = b[t];
      args = t === 'gnome-terminal' ? ['--', 'bash', '-li', fichero] : ['-e', 'bash', '-li', fichero];
    } else {
      throw new Error('Abrir terminales desde Collie aún no está soportado en Windows sin WSL');
    }
  }

  if (!simular) {
    const hijo = spawn(programa, args, opciones);
    hijo.on('error', () => {});
    hijo.unref();
  }
  const texto = fichero ? fs.readFileSync(fichero, 'utf8') : undefined;
  if (simular && fichero) fs.rmSync(fichero, { force: true });
  return { metodo: a.tipo, programa, args, guion: texto };
}
