import { paintTile } from './landscape-paint.js';

self.addEventListener('message', event => {
  const index = event.data;
  try {
    self.postMessage({ index, svg: paintTile(index) });
  } catch {
    self.postMessage({ index, failed: true });
  }
});
