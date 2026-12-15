import { registry } from '../../core/registry';
import { KIND_LABEL } from '../../core/types';
import { esc } from '../../core/utils';
import { icon } from '../icons';
import type { ViewCtx } from '../router';

export function renderSources({ root }: ViewCtx): void {
  const draw = () => {
    root.innerHTML =
      `<div class="phead"><button class="round" data-act="back" aria-label="Retour">${icon('back')}</button><h1 class="ptitle">Sources</h1></div>` +
      `<p class="hint">Panneau de debug. Pour ajouter une source : copiez <code>src/sources/_TemplateSource.ts</code>, puis enregistrez-la dans <code>src/sources/index.ts</code>.</p>` +
      `<ul class="srcs">${registry.all().map((a) => {
        const h = registry.health(a.id);
        const st = !h ? 'Non testée' : h.ok ? `OK · ${h.ms} ms` : `Échec · ${esc(h.error ?? '')}`;
        return `<li class="src-item"><div class="dot ${!h ? '' : h.ok ? 'ok' : 'ko'}"></div><div class="grow"><p class="ct">${esc(a.name)} <span class="cs">(${esc(a.id)})</span></p>` +
          `<p class="cs">${a.kinds.map((k) => KIND_LABEL[k]).join(', ')} · ${st}</p></div>` +
          `<button class="btn sm" data-test="${esc(a.id)}">Tester</button>` +
          `<label class="switch"><input type="checkbox" data-tg="${esc(a.id)}"${registry.isEnabled(a.id) ? ' checked' : ''}><span></span></label></li>`;
      }).join('')}</ul>`;
    root.querySelectorAll<HTMLElement>('[data-test]').forEach((b) => b.addEventListener('click', async () => {
      b.textContent = '…'; await registry.test(b.dataset.test!); draw();
    }));
    root.querySelectorAll<HTMLInputElement>('[data-tg]').forEach((b) => b.addEventListener('change', () => registry.setEnabled(b.dataset.tg!, b.checked)));
  };
  draw();
}
