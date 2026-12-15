(function () {
  // Dosyadan (file://) açılınca tarayıcı adres değiştirmeye izin vermez:
  // uygulamanın gezinmesi bellekte tutulan sahte bir geçmişle yapılır.
  var entries = [{ state: null, url: '/' }], idx = 0;
  function norm(u) {
    if (u == null || u === '') return entries[idx].url;
    var x = new URL(String(u), 'http://localhost' + entries[idx].url);
    return x.pathname + x.search + x.hash;
  }
  function cur() { return new URL('http://localhost' + entries[idx].url); }
  var hist = {
    get state() { return entries[idx].state; },
    get length() { return entries.length; },
    scrollRestoration: 'auto',
    pushState: function (s, _t, u) { entries = entries.slice(0, idx + 1); entries.push({ state: s, url: norm(u) }); idx++; },
    replaceState: function (s, _t, u) { entries[idx] = { state: s, url: norm(u) }; },
    go: function (n) {
      var ni = Math.max(0, Math.min(entries.length - 1, idx + (n || 0)));
      if (ni === idx) return;
      idx = ni;
      setTimeout(function () { window.dispatchEvent(new PopStateEvent('popstate', { state: entries[idx].state })); }, 0);
    },
    back: function () { this.go(-1); },
    forward: function () { this.go(1); },
  };
  var loc = {
    get href() { return cur().href; }, get pathname() { return cur().pathname; },
    get search() { return cur().search; }, get hash() { return cur().hash; },
    origin: 'http://localhost', host: 'localhost', hostname: 'localhost', protocol: 'http:', port: '',
    reload: function () { location.reload(); },
    replace: function (u) { hist.replaceState(null, '', u); },
    assign: function (u) { window.open(String(u), '_blank'); },
    toString: function () { return this.href; },
  };
  Object.defineProperty(window, 'history', { configurable: true, get: function () { return hist; } });
  Object.defineProperty(window, '__LSLOC', { configurable: true, get: function () { return loc; }, set: function (u) { window.open(String(u), '_blank'); } });
})();
