
const CACHE_NAME = 'attsuu-portal-v1';

// インストール
self.addEventListener('install', event => {
  self.skipWaiting();
});

// 古いキャッシュを削除
self.addEventListener('activate', event => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();

      await Promise.all(
        keys
          .filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      );

      await self.clients.claim();
    })()
  );
});

// 通信・キャッシュ管理
self.addEventListener('fetch', event => {
  const request = event.request;

  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // 外部サイトは対象外
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    (async () => {
      try {
        // HTTPキャッシュを使わず最新版を取得
        const response = await fetch(
          new Request(request, { cache: 'no-store' })
        );

        if (response.ok && response.type === 'basic') {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(request, response.clone());
        }

        return response;

      } catch (error) {
        // オフライン時は保存済みデータを利用
        const cached = await caches.match(request);

        if (cached) return cached;

        if (request.mode === 'navigate') {
          return new Response(
            'インターネットに接続できません。',
            {
              status: 503,
              headers: { 'Content-Type': 'text/plain; charset=utf-8' }
            }
          );
        }

        return new Response('', { status: 503 });
      }
    })()
  );
});
