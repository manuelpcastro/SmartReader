// EPUB → bloques: el libro es un ZIP con un índice (OPF) que fija el orden de los capítulos.

import { strFromU8, unzipSync } from 'fflate';
import { blocksFromHtml } from '../text/blocks';
import type { Lang } from '../text/language';
import type { Block } from '../text/segment';

export interface EpubContent {
  title: string;
  blocks: Block[];
  lang?: Lang;
}

/** Resuelve una ruta relativa ("../Text/c1.xhtml") respecto a la carpeta del OPF. */
function resolvePath(base: string, href: string): string {
  const parts = (base ? `${base}/${href}` : href).split('/');
  const out: string[] = [];
  for (const p of parts) {
    if (p === '..') out.pop();
    else if (p && p !== '.') out.push(p);
  }
  return out.join('/');
}

function parseXml(text: string): Document {
  const doc = new DOMParser().parseFromString(text, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length) throw new Error('El EPUB está dañado (índice ilegible).');
  return doc;
}

/** Busca por nombre local, ignorando prefijos de espacio de nombres (dc:title, opf:item…). */
function byLocalName(root: Document | Element, name: string): Element[] {
  return Array.from(root.getElementsByTagName('*')).filter((el) => el.localName === name);
}

export function readEpub(buffer: ArrayBuffer): EpubContent {
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(new Uint8Array(buffer));
  } catch {
    throw new Error('No se pudo abrir el EPUB: el archivo no es un ZIP válido.');
  }
  const text = (path: string): string | null => {
    const data = files[path] ?? files[decodeURIComponent(path)];
    return data ? strFromU8(data) : null;
  };

  // Libros con DRM: el contenido está cifrado (las fuentes ofuscadas sí se pueden leer).
  const FONT_OBFUSCATION = ['http://www.idpf.org/2008/embedding', 'http://ns.adobe.com/pdf/enc#RC'];
  const algorithms = [...(text('META-INF/encryption.xml') ?? '').matchAll(/Algorithm="([^"]+)"/g)].map((m) => m[1]);
  if (algorithms.some((a) => !FONT_OBFUSCATION.includes(a))) {
    throw new Error('Este EPUB está protegido con DRM y no se puede leer. Usa una copia sin protección.');
  }

  const container = text('META-INF/container.xml');
  if (!container) throw new Error('El archivo no parece un EPUB (falta META-INF/container.xml).');
  const opfPath = byLocalName(parseXml(container), 'rootfile')[0]?.getAttribute('full-path');
  const opfText = opfPath ? text(opfPath) : null;
  if (!opfPath || !opfText) throw new Error('El EPUB está dañado: no se encuentra su índice.');
  const opf = parseXml(opfText);
  const baseDir = opfPath.includes('/') ? opfPath.slice(0, opfPath.lastIndexOf('/')) : '';

  const title = byLocalName(opf, 'title')[0]?.textContent?.trim() ?? '';
  const langCode = byLocalName(opf, 'language')[0]?.textContent?.trim().toLowerCase() ?? '';
  const lang: Lang | undefined = langCode.startsWith('en') ? 'en' : langCode.startsWith('es') ? 'es' : undefined;

  const manifest = new Map<string, { href: string; type: string; props: string }>();
  for (const item of byLocalName(opf, 'item')) {
    const id = item.getAttribute('id');
    const href = item.getAttribute('href');
    if (id && href) {
      manifest.set(id, {
        href: resolvePath(baseDir, href.split('#')[0]),
        type: item.getAttribute('media-type') ?? '',
        props: item.getAttribute('properties') ?? '',
      });
    }
  }

  const blocks: Block[] = [];
  for (const ref of byLocalName(opf, 'itemref')) {
    if (ref.getAttribute('linear') === 'no') continue;
    const item = manifest.get(ref.getAttribute('idref') ?? '');
    if (!item || !/html/.test(item.type) || /\bnav\b/.test(item.props)) continue;
    const html = text(item.href);
    if (html) blocks.push(...blocksFromHtml(html, { bookChapter: true }));
  }
  if (!blocks.length) throw new Error('El EPUB no contiene texto legible (¿es un libro solo de imágenes?).');
  return { title, blocks, lang };
}
