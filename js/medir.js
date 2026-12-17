/* Medição anônima do Criou: conta visitas e passos (sem e-mail, sem cookie novo).
   Guarda a origem (?utm_source= ou ?ref=) no aparelho para saber de onde a pessoa veio. */
(function () {
  var ref = '';
  try {
    var u = new URLSearchParams(location.search);
    var r = (u.get('ref') || u.get('utm_source') || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 24);
    if (r) localStorage.setItem('criou_ref', r);
    ref = r || localStorage.getItem('criou_ref') || '';
  } catch (e) {}
  /* Cada evento conta uma vez por visita (aba aberta). */
  function medir(evento) {
    try {
      var k = 'criou_ev_' + evento;
      if (sessionStorage.getItem(k)) return;
      sessionStorage.setItem(k, '1');
    } catch (e) {}
    try {
      fetch('/api/evento', { method: 'POST', credentials: 'same-origin', keepalive: true,
        headers: { 'content-type': 'application/json' }, body: JSON.stringify({ evento: evento, origem: ref }) }).catch(function () {});
    } catch (e) {}
  }
  window.CriouMedir = medir;
  window.CriouOrigem = function () { return ref; };
  var pg = document.documentElement.getAttribute('data-medir');
  if (pg) medir(pg);
})();
