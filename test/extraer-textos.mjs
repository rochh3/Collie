// Saca de un fichero JS los textos fijos que pasan por el traductor: h`…`, crudo`…`, tr`…` y tr('…').
// Es un lector mínimo (cadenas, plantillas anidadas, comentarios y regex), suficiente para ui/ y sin dependencias.
export function leerJs(src) {
  const plantillas = []; // { etiqueta, partes }
  const cadenas = []; // { antes, valor }
  const cocer = (s) => s.replace(/\\(n|t|.)/g, (_, c) => (c === 'n' ? '\n' : c === 't' ? '\t' : c));
  let i = 0;
  function codigo(hastaLlave) {
    let prof = 0;
    let previo = ''; // código reciente sin espacios, para distinguir regex de división y ver la etiqueta
    while (i < src.length) {
      const c = src[i];
      if (c === '/' && src[i + 1] === '/') i = src.indexOf('\n', i) < 0 ? src.length : src.indexOf('\n', i);
      else if (c === '/' && src[i + 1] === '*') i = src.indexOf('*/', i) + 2;
      else if (c === "'" || c === '"') {
        const ini = ++i;
        while (src[i] !== c) i += src[i] === '\\' ? 2 : 1;
        cadenas.push({ antes: previo.slice(-12), valor: cocer(src.slice(ini, i++)) });
        previo += '_';
      } else if (c === '`') {
        const etiqueta = previo.match(/(?:^|[^\w$.])([a-z]+)$/i)?.[1] ?? '';
        i++;
        const partes = [''];
        while (src[i] !== '`') {
          if (src[i] === '\\') {
            partes[partes.length - 1] += cocer(src.slice(i, i + 2));
            i += 2;
          } else if (src[i] === '$' && src[i + 1] === '{') {
            i += 2;
            codigo(true);
            partes.push('');
          } else partes[partes.length - 1] += src[i++];
        }
        i++;
        plantillas.push({ etiqueta, partes });
        previo += '_';
      } else if (c === '/' && /(^|[(,=:[!&|?{};>]|return)$/.test(previo)) {
        let clase = false;
        i++;
        while (src[i] !== '/' || clase) {
          if (src[i] === '\\') i++;
          else if (src[i] === '[') clase = true;
          else if (src[i] === ']') clase = false;
          i++;
        }
        i++;
        previo += '_';
      } else {
        if (hastaLlave && c === '{') prof++;
        if (hastaLlave && c === '}' && prof-- === 0) return void i++;
        if (/\s/.test(c)) previo += /\w$/.test(previo) && /\w/.test(src[i + 1] ?? '') ? ' ' : '';
        else previo += c;
        i++;
      }
    }
  }
  codigo(false);
  return { plantillas, cadenas };
}
