// Menü und aktive Reiter, auf allen Seiten gleich
(() => {
  const menu = document.getElementById('menu'); if (!menu) return;
  const openers = document.querySelectorAll('[data-menu]');
  const mark = (on) => openers.forEach((b) => b.setAttribute('aria-expanded', String(on)));
  openers.forEach((b) => b.addEventListener('click', () => { menu.showModal ? menu.showModal() : menu.setAttribute('open', ''); mark(true); }));
  menu.addEventListener('close', () => mark(false));
  menu.addEventListener('click', (e) => { if (e.target === menu || e.target.closest('[data-menu-close], a')) menu.close(); });
  // Sprache wechseln, ohne die Ansicht zu verlieren
  document.querySelectorAll('#lang a').forEach((a) => a.addEventListener('click', () => { if (document.body.hasAttribute('data-app')) a.hash = location.hash; }));
  window.AISM = { tab(id) { document.querySelectorAll('[data-tab]').forEach((a) => { if (a.dataset.tab === id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }); } };
})();
