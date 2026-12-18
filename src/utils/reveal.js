const BATCH_STEP_MS = 70;
const BATCH_CAP_MS = 350;
const SKIP = '.page-header, .fab';

let observer = null;

function watch(el) {
  if (!(el instanceof Element) || el.matches(SKIP)) return;
  if (el.dataset.revealDone || el.classList.contains('is-in')) return;
  el.dataset.revealDone = '1';
  observer.observe(el);
}

function unwatch(el) {
  if (!(el instanceof Element) || !el.dataset.revealDone) return;
  delete el.dataset.revealDone;
  observer.unobserve(el);
}

function scan(node) {
  if (!(node instanceof Element)) return;
  if (node.matches('.page')) {
    node.querySelectorAll(':scope > *').forEach(watch);
    return;
  }
  if (node.parentElement && node.parentElement.classList.contains('page')) watch(node);
}

function unscan(node) {
  if (!(node instanceof Element)) return;
  unwatch(node);
  if (node.matches('.page')) node.querySelectorAll(':scope > *').forEach(unwatch);
}

function reveal(entries) {
  const shown = entries.filter((e) => e.isIntersecting);
  shown.sort((a, b) =>
    a.target.compareDocumentPosition(b.target) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
  );
  shown.forEach((entry, i) => {
    entry.target.style.setProperty('--rd', `${Math.min(i * BATCH_STEP_MS, BATCH_CAP_MS)}ms`);
    entry.target.classList.add('is-in');
    observer.unobserve(entry.target);
  });
}

export function initReveal() {
  if (observer) return;
  if (!document.documentElement.classList.contains('js-reveal')) return;
  if (!('IntersectionObserver' in window)) return;

  observer = new IntersectionObserver(reveal, {
    rootMargin: '0px 0px -48px 0px',
    threshold: 0,
  });

  document.querySelectorAll('.page').forEach(scan);

  new MutationObserver((muts) => {
    for (const m of muts) {
      m.addedNodes.forEach(scan);
      m.removedNodes.forEach(unscan);
    }
  }).observe(document.body, { childList: true, subtree: true });
}
