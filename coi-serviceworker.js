/*! coi-serviceworker v0.1.7 - Guido Zuidhof, licensed under MIT */
let coepCredentialless = false;
if (typeof window === 'undefined') {
  self.addEventListener('install', () => self.skipWaiting());
  self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
  self.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'coepCredentialless') {
      coepCredentialless = event.data.value;
    }
  });
  self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.cache === 'only-if-cached' && req.mode !== 'same-origin') return;
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.status === 0) return res;
          const headers = new Headers(res.headers);
          headers.set('Cross-Origin-Embedder-Policy', coepCredentialless ? 'credentialless' : 'require-corp');
          if (!coepCredentialless) headers.set('Cross-Origin-Resource-Policy', 'cross-origin');
          headers.set('Cross-Origin-Opener-Policy', 'same-origin');
          return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
        })
        .catch((err) => console.error(err))
    );
  });
} else {
  (() => {
    const script = document.currentScript;
    if (script && script.dataset.coep === 'credentialless') coepCredentialless = true;
    const n = navigator;
    if (n.serviceWorker && n.serviceWorker.controller) {
      n.serviceWorker.controller.postMessage({ type: 'coepCredentialless', value: coepCredentialless });
    }
    if (window.crossOriginIsolated !== false || !n.serviceWorker) return;
    n.serviceWorker.register(script ? script.src : 'coi-serviceworker.js').then((reg) => {
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        nw.addEventListener('statechange', () => {
          if (nw.state === 'installed' && n.serviceWorker.controller) window.location.reload();
        });
      });
      if (reg.active && !n.serviceWorker.controller) window.location.reload();
    });
  })();
}
