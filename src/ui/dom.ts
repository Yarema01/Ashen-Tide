import { tr } from '../i18n';

type Child = Node | string | number | null | undefined | false | Child[];
type Props = Record<string, unknown> & { onclick?: (e: MouseEvent) => void };

/** Creates an element from a "tag.class.class" selector. Texts are shown in the chosen language. */
export function h<K extends keyof HTMLElementTagNameMap>(sel: K | `${K}.${string}`, props?: Props | Child, ...children: Child[]): HTMLElementTagNameMap[K] {
  const [tag, ...cls] = sel.split('.');
  const el = document.createElement(tag) as HTMLElementTagNameMap[K];
  if (cls.length) el.className = cls.join(' ');
  if (props && typeof props === 'object' && !(props instanceof Node) && !Array.isArray(props)) {
    for (const [k, v] of Object.entries(props)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === 'style') el.setAttribute('style', String(v));
      else if (k === 'html') el.innerHTML = String(v);
      else if (k.startsWith('on')) (el as unknown as Record<string, unknown>)[k] = v;
      else if (k === 'class') el.className += ` ${String(v)}`;
      else if (k === 'title' || k === 'aria-label') el.setAttribute(k, tr(String(v)));
      else el.setAttribute(k, v === true ? '' : String(v));
    }
  } else if (props !== undefined) children.unshift(props as Child);
  append(el, children);
  return el;
}

function append(el: Node, children: Child[]): void {
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    if (Array.isArray(c)) append(el, c);
    else el.appendChild(c instanceof Node ? c : document.createTextNode(tr(String(c))));
  }
}

/** Writes text only when it changed, so idle frames cost nothing. */
export function setText(el: HTMLElement, text: string): void {
  const s = tr(text);
  if (el.textContent !== s) el.textContent = s;
}

export function setStyle(el: HTMLElement, name: string, value: string): void {
  const key = `$${name}`;
  const store = el as unknown as Record<string, string>;
  if (store[key] === value) return;
  store[key] = value;
  el.style.setProperty(name, value);
}
