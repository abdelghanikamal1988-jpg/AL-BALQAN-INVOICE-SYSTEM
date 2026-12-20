const BATCH_STEP_MS = 70;
const BATCH_CAP_MS = 350;
const SKIP = '.page-header, .fab';
const RETRY_MS = [1000, 3000, 7000];

let observer = null;

function watch(el) {
  if (!(el instanceof Element) || el.matches(SKIP)) return;
  if (el.classList.contains('is-in')) return;
  el.dataset.revealDone = '1';
  observer.observe(el);
}

function unwatch(el) {
  if (!(el instanceof Element) || !el.dataset.revealDone) return;
  delete el.dataset.revealDone;
  observer.unobserve(el);
}

function watchPage(page) {
  page.querySelectorAll(':scope > *').forEach(watch);
}

function scan(node) {
  if (!(node instanceof Element)) return;
  if (node.parentElement && node.parentElement.classList.contains('page')) watch(node);
  if (node.matches('.page')) watchPage(node);
  node.querySelectorAll('.page').forEach(watchPage);
}

function unscan(node) {
  if (!(node instanceof Element)) return;
  unwatch(node);
  node.querySelectorAll('[data-reveal-done]').forEach(unwatch);
}

function rescan() {
  document.querySelectorAll('.page').forEach(watchPage);
}

function onMutation(m) {
  if (m.type === 'attributes') {
    const t = m.target;
    if (!(t instanceof Element)) return;
    if (t.parentElement && t.parentElement.classList.contains('page')) watch(t);
    else if (t.matches('.page')) watchPage(t);
    return;
  }
  m.addedNodes.forEach(scan);
  m.removedNodes.forEach(unscan);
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

  rescan();

  new MutationObserver((muts) => muts.forEach(onMutation)).observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['class'],
  });

  RETRY_MS.forEach((ms) => setTimeout(rescan, ms));
  window.addEventListener('hashchange', () => setTimeout(rescan, 80));
}
