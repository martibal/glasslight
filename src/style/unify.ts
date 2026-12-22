// One look across the old and the new screens. The legacy game set its own type (Georgia titles,
// Figtree and Fraunces text, Jost in the result sheet) and boxed navigation buttons; the new
// screens use Nunito titles, Inter text and plain icons. This brings the old screens to the new
// look without touching their layout:
//  - the legacy font names point at the menu fonts (a later @font-face with the same name wins),
//  - the title variables point at Nunito,
//  - the shared back and home buttons lose their boxes,
//  - UI strings use a comma instead of a middle dot.

declare const GL34: { resources?: unknown; apply?: () => void } | undefined;

const INTER = 'media/d2ed2985c1f5.woff2';
const NUNITO = 'media/629b7f5a5791.woff2';

export const CSS = `
@font-face{font-family:Figtree;src:url(${INTER}) format("woff2");font-weight:100 900;font-style:normal;font-display:swap}
@font-face{font-family:GLJost;src:url(${INTER}) format("woff2");font-weight:100 900;font-style:normal;font-display:swap}
@font-face{font-family:Fraunces;src:url(${NUNITO}) format("woff2");font-weight:200 1000;font-style:normal;font-display:swap}
@font-face{font-family:Georgia;src:url(${NUNITO}) format("woff2");font-weight:200 1000;font-style:normal;font-display:swap}
:root:root{--glui-title:GLMenuNunito,Nunito,system-ui,sans-serif!important;--gl-font-title:GLMenuNunito,Nunito,system-ui,sans-serif!important;--gl-font-body:GLMenuInter,Inter,system-ui,sans-serif!important}
html body #game35 #gameLevel35,html body #gameLevel35{font-family:GLMenuNunito,system-ui,sans-serif!important;font-weight:600!important;letter-spacing:.2px}
html body #gl50Nav button{background:none!important;box-shadow:none!important;border:0!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
html body #gl50Nav button svg{filter:drop-shadow(0 1px 6px rgb(0 0 0 / .65))}
html body #gl19Dialog #gl19Primary{background:none!important;box-shadow:none!important;border:0!important;border-bottom:1px solid #f4e2c366!important;border-radius:0!important;color:#f4e2c3!important;font-family:GLMenuNunito,system-ui,sans-serif!important;font-weight:600!important;width:auto!important;min-height:0!important;margin:8px auto 0!important;padding:10px 6px 8px!important;display:block!important}
html body #gl19Dialog #gl19Cancel{background:none!important;box-shadow:none!important;border:0!important;outline:0!important;color:#c4cdd9!important;opacity:.8;font-weight:500!important;width:auto!important;min-height:0!important;margin:6px auto 0!important;padding:10px 6px!important;display:block!important}
html body #gl19Dialog #gl19Cancel[hidden]{display:none!important}
html body #gl19Dialog button:focus-visible{outline:1px solid #f4e2c399!important;outline-offset:3px}
html body #game35 #p4mode #p4light[aria-pressed="true"],html body #game35 #p4mode #p4mark[aria-pressed="true"]{background:radial-gradient(60% 55% at 50% 42%,rgb(244 205 131 / .2),transparent 72%)!important;border-color:transparent!important;box-shadow:none!important;color:#f6dba6!important}
html body #ring31 nav button{background:none!important;box-shadow:none!important;border:0!important}
html body #ring31 .geoModes button[aria-pressed="true"]{background:radial-gradient(60% 55% at 50% 42%,rgb(244 205 131 / .2),transparent 72%)!important;box-shadow:none!important;border-color:transparent!important;color:#f6dba6!important}
html body #ring31 .geoModes button[aria-pressed="false"]{background:none!important;box-shadow:none!important}
#gl19Dialog h2,#gl19Dialog h3,#gl19Title{font-family:GLMenuNunito,system-ui,sans-serif!important;font-weight:600!important}
`;

/** Replaces " · " between parts of a UI string with ", ". Placeholders and other text stay. */
export function undot(s: string): string {
  return s.replace(/\s+·\s+/g, ', ');
}

function walk(o: unknown): void {
  if (!o || typeof o !== 'object') return;
  const rec = o as Record<string, unknown>;
  for (const k of Object.keys(rec)) {
    const v = rec[k];
    if (typeof v === 'string') {
      if (v.includes('·')) rec[k] = undot(v);
    } else walk(v);
  }
}

export function startUnify(): void {
  const style = document.createElement('style');
  style.id = 'glUnify';
  style.textContent = CSS;
  document.head.append(style); // last in <head>: its rules and font faces come after the legacy ones
  try {
    if (GL34?.resources) {
      walk(GL34.resources);
      GL34.apply?.();
    }
  } catch (e) {
    console.warn('Glasslight unify strings', e);
  }
}
