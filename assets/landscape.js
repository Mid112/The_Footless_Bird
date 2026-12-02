// Windowed SVG scroll. The first two panels are cached exports of the same
// deterministic painter used by the worker for every other piece of the world.
const NS = 'http://www.w3.org/2000/svg';
const TILE = 900;
const HEIGHT = 650;
const stock = new Map([
  [-1, new URL('./ink-west.svg', import.meta.url).href],
  [0, new URL('./ink-east.svg', import.meta.url).href]
]);

export function mountLandscape(container, options = {}) {
  const root = document.createElementNS(NS, 'svg');
  root.setAttribute('aria-hidden', 'true');
  root.setAttribute('focusable', 'false');
  root.setAttribute('preserveAspectRatio', 'none');
  Object.assign(root.style, {display:'block', width:'100%', height:'100%',
    position:'absolute', inset:'0', overflow:'hidden', pointerEvents:'none', background:'#f4f2e9'});
  container.append(root);

  let stopped = false, frame = 0, idle = 0, workerBusy = false;
  let worldX = Number.isFinite(options.worldX) ? options.worldX : 0;
  let span = 1250, visibleHeight = HEIGHT, narrowOffset = 0;
  let queue = [], worker = null, modulePromise;
  const active = new Map();
  const inflight = new Set();
  const cache = new Map();
  const requestIdle = window.requestIdleCallback ?
    fn => window.requestIdleCallback(fn, {timeout:130}) :
    fn => window.setTimeout(fn, 4);
  const cancelIdle = window.cancelIdleCallback ?
    id => window.cancelIdleCallback(id) : id => window.clearTimeout(id);

  function remember(index, svg) {
    inflight.delete(index);
    if(stopped) return;
    const url = URL.createObjectURL(new Blob([svg], {type:'image/svg+xml'}));
    const old = cache.get(index);
    if(old) URL.revokeObjectURL(old.url);
    cache.set(index, {url, svg});
    const element = active.get(index);
    if(element) element.setAttribute('href', url);
    for(const [key, saved] of cache){
      if(cache.size <= 8) break;
      if(!active.has(key)) {
        URL.revokeObjectURL(saved.url);
        cache.delete(key);
      }
    }
  }

  function pump() {
    if(stopped || workerBusy || idle) return;
    while(queue.length && (inflight.has(queue[0]) || cache.has(queue[0]) || !active.has(queue[0]))) queue.shift();
    if(!queue.length) return;
    const index = queue.shift();
    inflight.add(index);
    workerBusy=true;
    if(worker){
      worker.postMessage(index);
    } else {
      idle=requestIdle(async () => {
        idle=0;
        try{
          modulePromise ??= import('./landscape-paint.js');
          const painter=await modulePromise;
          if(!stopped && active.has(index)) remember(index, painter.paintTile(index));
        } finally{
          inflight.delete(index);
          workerBusy=false;
          pump();
        }
      });
    }
  }

  function useFallback() {
    worker?.terminate();
    worker=null;
    queue=[...inflight, ...queue];
    inflight.clear();
    workerBusy=false;
    pump();
  }
  function initWorker(){
    if(worker || stopped || !('Worker' in window)) return;
    try {
      worker = new Worker(new URL('./landscape-worker.js', import.meta.url), {type:'module'});
      worker.addEventListener('message', e => {
        if(stopped) return;
        if(e.data.failed) {useFallback(); return;}
        remember(e.data.index,e.data.svg);
        workerBusy=false;
        pump();
      });
      worker.addEventListener('error', useFallback, {once:true});
    } catch { worker=null; }
  }

  function panel(index){
    const elem=document.createElementNS(NS, 'image');
    const dest=index*TILE;
    elem.setAttribute('x',dest);
    elem.setAttribute('width',TILE+.05);
    elem.setAttribute('height',HEIGHT);
    elem.setAttribute('preserveAspectRatio','none');
    // Some strict embedding policies allow same-origin SVG files but disallow
    // blob-backed images. In that case mount our own trusted generated paths.
    elem.addEventListener('error', () => {
      if(stopped || active.get(index)!==elem) return;
      const svg=cache.get(index)?.svg;
      if(!svg){
        if(!inflight.has(index)){
          if(!worker) initWorker();
          queue.unshift(index);
          pump();
        }
        return;
      }
      const inline = new DOMParser().parseFromString(svg,'image/svg+xml').documentElement;
      inline.setAttribute('x',dest);
      inline.setAttribute('y',0);
      elem.replaceWith(inline);
      active.set(index,inline);
    });
    active.set(index,elem);
    root.append(elem);
    const source=stock.get(index) || cache.get(index)?.url;
    if(source) elem.setAttribute('href',source);
    return elem;
  }

  function update() {
    frame=0;
    if(stopped) return;
    const center=worldX+narrowOffset, left=center-span/2;
    root.setAttribute('viewBox', [left, HEIGHT-visibleHeight, span, visibleHeight].join(' '));
    const lo=Math.floor((left-185)/TILE), hi=Math.floor((left+span+185)/TILE);
    for(const [index,node] of active){
      if(index < lo || index > hi) {
        node.remove();
        active.delete(index);
      }
    }
    const missing=[];
    for(let i=lo; i<=hi; i++){
      if(!active.has(i)) panel(i);
      if(!stock.has(i) && !cache.has(i) && !inflight.has(i)) missing.push(i);
    }
    queue=missing.sort((a,b) => Math.abs((a+.5)*TILE-center)-Math.abs((b+.5)*TILE-center));
    if(queue.length && !worker && !modulePromise) initWorker();
    pump();
  }
  function resize() {
    const w=container.clientWidth, h=container.clientHeight;
    if(w<1 || h<1) return;
    const natural=w/h*HEIGHT;
    span=Math.max(855,natural);
    visibleHeight=HEIGHT+Math.min(200,Math.max(0,855-natural)*.39);
    narrowOffset=Math.max(0,(855-natural)*.18);
    update();
  }
  const observer=typeof ResizeObserver !=='undefined' ? new ResizeObserver(resize) : null;
  observer?.observe(container);
  if(!observer) window.addEventListener('resize',resize);
  resize();
  return {
    moveTo(next){
      if(stopped || !Number.isFinite(next) || next===worldX) return;
      worldX=next;
      if(!frame) frame=requestAnimationFrame(update);
    },
    destroy(){
      stopped=true;
      if(frame) cancelAnimationFrame(frame);
      if(idle) cancelIdle(idle);
      observer?.disconnect();
      window.removeEventListener('resize',resize);
      worker?.terminate();
      for(const tile of cache.values()) URL.revokeObjectURL(tile.url);
      cache.clear();
      root.remove();
    }
  };
}
