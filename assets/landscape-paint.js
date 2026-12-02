import { Mount, Arch, Noise, water, seedBrushes, hash, random } from './vendor/shan-shui.js';

export const TILE = 900;
export const HEIGHT = 650;
const PAPER = '#f4f2e9';
const round = n => Math.round(n * 10) / 10;
const pos = (x, y) => round(x) + ' ' + round(y);
const roll = (min, max) => min + random() * (max - min);
const idSeed = (i, n) => hash(i, 87391 + n * 7919);

const definitions = `<defs>
  <linearGradient id="distant" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#a8b2a5"/><stop offset=".65" stop-color="#d1d4c6"/><stop offset="1" stop-color="#e7e8db"/></linearGradient>
  <linearGradient id="front" x1=".05" y1="0" x2=".62" y2="1"><stop stop-color="#a9b2a2"/><stop offset=".38" stop-color="#d6d8c9"/><stop offset=".77" stop-color="#e2e2d4"/><stop offset="1" stop-color="#cecfbd"/></linearGradient>
  <linearGradient id="middle" x1=".2" y1="0" x2=".5" y2="1"><stop stop-color="#bdc5b7"/><stop offset=".5" stop-color="#d8dccf"/><stop offset="1" stop-color="#e6e7da"/></linearGradient>
  <linearGradient id="cliff" x1="0" y1="0" x2=".86" y2="1"><stop stop-color="#819081"/><stop offset=".4" stop-color="#b6c0ad"/><stop offset=".8" stop-color="#d9dbca"/><stop offset="1" stop-color="#c0c6b5"/></linearGradient>
  <linearGradient id="river" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#e8eadd"/><stop offset="1" stop-color="${PAPER}"/></linearGradient>
  <linearGradient id="farFade" x1="0" x2="0" y1="0" y2="1"><stop stop-color="white" offset=".47"/><stop stop-color="#ececec" offset=".65"/><stop stop-color="#222" offset=".96"/><stop stop-color="black" offset="1"/></linearGradient>
  <mask id="mist"><rect width="1" height="1" fill="url(#farFade)"/></mask>
</defs>`.replace('id="mist"', 'id="mist" maskContentUnits="objectBoundingBox"');

function elem(path, fill, opacity = 1) {
  return '<path d="' + path + '" fill="' + fill + '" opacity="' + roundAlpha(opacity) + '"/>';
}
function roundAlpha(value) { return Math.round(value * 1000) / 1000; }
function line(path, color, width, opacity) {
  return '<path d="' + path + '" fill="none" stroke="' + color + '" stroke-width="' + round(width) + '" opacity="' + roundAlpha(opacity) + '" stroke-linecap="round" stroke-linejoin="round"/>';
}

function horizon(left, height, amplitude, salt, color, opacity, step = 6) {
  const ridge = [];
  for (let x = left - step; x <= left + TILE + step; x += step) {
    const macro = Noise.noise(x * .0018, salt, 1);
    const mid = Noise.noise(x * .008, salt + 1, 1);
    const edge = Noise.noise(x * .032, salt + 2, 1);
    const y = height - amplitude * (macro * .64 + mid * .5 + edge * .08);
    ridge.push(pos(x,y));
  }
  return elem('M' + ridge.join(' L') + ' L' + pos(left + TILE+step, height + 24)
    + ' L' + pos(left-step, height + 24) + ' Z', color, opacity);
}

function farRange(left) {
  return '<g mask="url(#mist)">' +
    horizon(left, 372, 164, 61, '#b0bbaa', .37) +
    horizon(left, 410, 172, 30, '#a7b2a4', .4) +
    horizon(left, 450, 183, 36, 'url(#distant)', .73, 5) + '</g>';
}

const ridge = (x, y, w, h, level, seed) => ({ type:'ridge', x, y, w, h, level, seed });
const shore = (x, y, w, level, seed, tower = false) => ({ type:'shore', x, y, w, level, seed, tower });
const skiff = (x, y, scale, seed) => ({ type:'skiff', x, y, w:135, scale, seed, level:4 });
const flight = (x, y, scale, seed) => ({type:'flight', x, y, w:100, scale, seed, level:5});

function landforms(i) {
  if (i === -1) return [
    ridge(-770, 381, 609, 353, 0, 14),
    ridge(-495, 403, 524, 349, 0, 53),
    ridge(-285, 413, 365, 202, 0, 89),
    ridge(-657, 462, 575, 515, 1, 22),
    ridge(-525, 496, 394, 520, 2, 69),
    ridge(-820, 512, 480, 560, 2, 46),
    shore(-449, 506, 357, 3, 24, true),
    shore(-692, 565, 435, 4, 76),
    skiff(-179, 531, .48, 29),
    flight(-238, 159, .56, 31)
  ];
  if (i === 0) return [
    ridge(133, 406, 340, 146, 0, 31),
    ridge(291, 400, 470, 339, 0, 94),
    ridge(570, 398, 540, 435, 0, 33),
    ridge(427, 444, 490, 510, 1, 56),
    ridge(689, 455, 475, 640, 1, 83),
    ridge(555, 489, 578, 642, 2, 273),
    ridge(809, 515, 535, 558, 2, 75),
    shore(540, 508, 345, 3, 33, false),
    shore(764, 574, 485, 4, 493, true),
    skiff(164, 460, .27, 22),
    flight(245, 142, 1.05, 74)
  ];
  seedBrushes(idSeed(i, 0));
  const base = i * TILE;
  const objects = [];
  const count = Math.floor(roll(2, 5));
  for (let j = 0; j < count; j++) {
    objects.push(ridge(base + (j+.4)*TILE/count + roll(-60,60), roll(380,443), roll(320,660), roll(180,515), 0, idSeed(i, j+1)));
  }
  const broad = roll(50, 850);
  objects.push(ridge(base + broad, roll(430,474), roll(390,710), roll(325,655), 1, idSeed(i,8)));
  if (random() < .9) {
    objects.push(ridge(base + Math.max(90,Math.min(810, broad + roll(-165, 285))), roll(465,520), roll(360,650), roll(270,675), 2, idSeed(i,9)));
  }
  objects.push(shore(base + roll(95,805), roll(489,549), roll(238,443), 3, idSeed(i,10), random() < .56));
  if (random() < .72) objects.push(shore(base + roll(80,820), roll(556,606), roll(250,453), 4, idSeed(i,11), false));
  if (random() < .76) objects.push(skiff(base + roll(120,780), roll(484,565), roll(.32,.63), idSeed(i,12)));
  if (random() < .54) objects.push(flight(base+roll(160,760), roll(107,220), roll(.55,1), idSeed(i,13)));
  return objects;
}

function brushstroke(x1,y1,x2,y2,width,bend, shade, alpha) {
  const mx = (x1+x2)*.5 + bend;
  const my = (y1+y2)*.5 - Math.abs(bend)*.23;
  return elem('M'+pos(x1,y1)+' Q'+pos(mx,my-width)+' '+pos(x2,y2)+' Q'+pos(mx,my+width)+' '+pos(x1,y1)+'Z', shade, alpha);
}

// Old mountain pines have irregular crowns. Each clump is a fan of tapered
// strokes tied to a particular branch, so it stays coherent at every zoom.
function pine(x, y, size, lean, strength) {
  const dark='#3b493f', lighter='#586657';
  const h=size, pattern=[];
  const crownX = x+lean*h;
  pattern.push(elem('M'+pos(x-h*.02,y)+' Q'+pos(x-h*.065,y-h*.34)+' '+pos(x+lean*h*.45,y-h*.57)+
    ' Q'+pos(crownX-h*.04,y-h*.76)+' '+pos(crownX,y-h)+' Q'+pos(crownX+h*.01,y-h*.78)+' '+pos(x+lean*h*.52,y-h*.56)+
    ' Q'+pos(x-h*.018,y-h*.32)+' '+pos(x+h*.026,y)+'Z',dark,.9));
  const branches = h > 49 ? 11 : 8;
  for(let j=0;j<branches;j++){
    const t=(j + .8)/(branches+.6), sx=x+lean*h*(.1+.9*t), sy=y-h*(.23+.7*t);
    const dir=j%2===0 ? -1 : 1;
    const reach=h*(.43-.31*t)*roll(.67,1.16);
    const ex=sx+dir*reach, ey=sy-h*roll(.045,.125);
    pattern.push(brushstroke(sx,sy,ex,ey,h*.013*(1-.65*t),dir*reach*.12,dark,.88));
    const clusters= t>.8 ? 2:3;
    for(let k=0;k<clusters;k++){
      const f=(k+1)/(clusters+.4);
      const cx=sx+(ex-sx)*f + roll(-1.4,1.4), cy=sy+(ey-sy)*f;
      const rad=h*(.10-.037*t)*roll(.75,1.24);
      let needles='';
      for(let n=0;n<13;n++){
        const a=3.23+n*(2.92/12)+roll(-.1,.1), r=rad*roll(.7,1.48);
        const tx=cx+Math.cos(a)*r*1.29, ty=cy+Math.sin(a)*r*.75;
        needles+='M'+pos(cx,cy)+' Q'+pos((cx+tx)/2,(cy+ty)/2-r*.13)+' '+pos(tx,ty)+
          ' Q'+pos((cx+tx)/2,(cy+ty)/2+r*.05)+' '+pos(cx,cy)+'Z ';
      }
      pattern.push(elem(needles, k===1?lighter:dark, roll(.7,.94)));
    }
  }
  return '<g opacity="'+strength+'">'+pattern.join('')+'</g>';
}

function island(obj) {
  const {x,y,w,seed,level,tower}=obj;
  seedBrushes(seed, '#d8dacb', [42,55,45]);
  const spread=w/2, rh=level===4 ? 38:22;
  const shape = u => Math.pow(Math.max(0,Math.sin(u*Math.PI)), .79) *
    (rh*.6+rh*.7*Noise.noise(u*6.5,seed%321,2)) + 2.2*Noise.noise(u*16,seed%41);
  const bank = [], bottom=[];
  for(let j=0;j<=66;j++){
    const u=j/66, xx=-spread+w*u;
    bank.push([xx,-shape(u)+roll(-.9,.9)]);
    bottom.push([xx, Math.sin(u*Math.PI)*(6+Noise.noise(u*4,seed%86)*6)+roll(-.6,.6)]);
  }
  const string = p => p.map(t=>pos(t[0],t[1])).join(' ');
  const land='M'+string(bank)+' L'+string(bottom.reverse())+'Z';
  const drawing = [elem(land,level===4?'#aeb9a6':'#c3cbb9',.93),
    line('M'+string(bank), '#536352', 1.15,.8)];
  // Horizontal shoreline brush marks preserve the light plane of the river.
  for(let j=0;j<55;j++){
    const u=roll(.04,.96), xx=-spread+w*u, s=roll(3,19), yy=roll(-.4,1)*shape(u)*-.92;
    drawing.push(brushstroke(xx,yy,xx+s,yy+roll(-1.5,1.5),roll(.21,1.04),roll(-1.6,1.9),'#65715f',roll(.2,.59)));
  }
  if(tower) {
    const px= -w*.08, py=-shape(.42)+1, scale= level===4?.67:.54;
    drawing.push('<g transform="translate('+pos(px,py)+') scale('+scale+')">'+
      Arch.arch03(0,0,seed,{wid:42,hei:8.9,rot:.61,sto:4,per:3.7})+'</g>');
  }
  const treeGroup = tower ? -.49 : .35;
  const trees = level===4 ? 13:10;
  const treeItems = [];
  for(let j=0;j<trees;j++){
    const u = .08+.84*j/(trees-1)+roll(-.026,.03);
    if(tower && Math.abs(u-.42)<.11) continue;
    const yy=-shape(u), xx=-spread+w*u, edge= Math.sin(u*Math.PI);
    const envelope=.54 + .48 * Math.cos((u + treeGroup)*Math.PI*1.7);
    const h=roll(18,45)*(level===4?1.27:.83)*(.6+edge*.4)*envelope;
    treeItems.push({xx,yy,h,lean:roll(-.24,.32)});
  }
  treeItems.sort((a,b)=>a.h-b.h);
  for(const t of treeItems) drawing.push(pine(t.xx,t.yy+1,t.h,t.lean, level===4?.96:.82));
  for(let j=0;j<10;j++){
    const xx=roll(-spread*.8, spread*.8), yy=roll(8,19);
    drawing.push(brushstroke(xx,yy,xx+roll(8,48),yy+roll(-.5,.6),roll(.3,.8),1,'#7e8a76',roll(.21,.44)));
  }
  return '<g transform="translate('+pos(x,y)+')">'+drawing.join('')+'</g>';
}

function bird(obj){
  const {x,y,scale,seed}=obj;
  // A silhouette seen almost edge-on has two unequal wings and no dangling feet.
  const tilt = (seed%19)-14;
  const wing = 'M-26 -6 C-18 -5 -10 -4 -3 -.6 C-5 -3 -8 -8 -10 -11 C-5 -9 -.8 -5 2 -1.4 C9 -3 16 -5 27 -10 C22 -4 14 .4 5 1.5 Q2 1.7 .4 3 Q-1 2.5 -2 1 C-10 -1 -18 -2 -26 -6Z';
  return '<g transform="translate('+pos(x,y)+') rotate('+tilt+') scale('+scale+')">'+elem(wing,'#343e35',.89)+'</g>';
}

function paintObject(obj) {
  if(obj.type==='flight') return bird(obj);
  if(obj.type==='shore') return island(obj);
  if(obj.type==='skiff'){
    seedBrushes(obj.seed,'#d7d9c9',[38,46,39]);
    const s=obj.scale, f=obj.seed%2===0 ? -1:1;
    return '<g transform="translate('+pos(obj.x,obj.y)+') scale('+f*s+' '+s+')">'+
      line('M-14 12 Q34 10 93 13', '#687567',1.5,.36)+
      Arch.boat01(0,0,obj.seed,{sca:1,len:96})+'</g>';
  }
  const level=obj.level, groupSeed = obj.seed>>>0, noiseSeed = (groupSeed%2011) *.73;
  const ink = [[102,116,101],[74,87,74],[48,60,49]][level];
  seedBrushes(groupSeed, ['#e0e4d7','#d8ddcd','#d0d5c2'][level],ink);
  const scale = level===0 ? .78 : 1;
  let feature=Mount.mountain(0,420,noiseSeed,{
    wid:obj.w/scale,hei:obj.h/scale,tex:[92,145,210][level],
    veg:level===2,detail:level, wash:'url(#'+(['middle','front','cliff'][level])+')',
    col:()=>'rgba(100,100,100,'+roll(.045,level===2?.44:.32).toFixed(3)+')'
  });
  if (level===0) feature='<g mask="url(#mist)">'+feature+'</g>';
  return '<g transform="translate('+pos(obj.x,obj.y)+') scale('+scale+') translate(0 -420)" opacity="'+([.70,.87,.99][level])+'">'+feature+'</g>';
}

const features = new Map();
function cachedObject(obj) {
  const id=[obj.type,obj.seed,obj.x].join(':');
  if(!features.has(id)){
    if(features.size >= 64) features.delete(features.keys().next().value);
    features.set(id,paintObject(obj));
  }
  return features.get(id);
}
function rippleTile(i){
  seedBrushes(idSeed(i,73), PAPER,[99,115,97]);
  const left=i*TILE, lines=[];
  for(let j=0;j<29;j++){
    const x=roll(8,TILE-109), y=roll(442,630), length=roll(13,91);
    const contrast=roll(.12,.35);
    lines.push(brushstroke(x,y,x+length,y+roll(-.9,.9),roll(.22,.58),.3,'#8e9b87',contrast));
    if(j%5===0) lines.push(brushstroke(x+5,y+2.3,x+length*.65,y+2, .28,.3,'#909d89',contrast));
  }
  // Water from the upstream renderer stays under a few islands.
  lines.push('<g opacity=".24">'+water(TILE*.73,517,i,{len:169,hei:.75,clu:5})+'</g>');
  return '<g transform="translate('+left+' 0)">'+lines.join('')+'</g>';
}

export function paintTile(index) {
  const x=index*TILE, forms=[];
  for(let i=index-1;i<=index+1;i++){
    for(const obj of landforms(i)){
      const margin=obj.w*.55 + 45;
      if(obj.x+margin >= x && obj.x-margin <= x+TILE) forms.push(obj);
    }
  }
  forms.sort((a,b)=>a.level-b.level || a.y-b.y || a.x-b.x);
  const art= forms.map(cachedObject).join('');
  return '<svg xmlns="http://www.w3.org/2000/svg" width="'+TILE+'" height="'+HEIGHT+'" viewBox="'+x+' 0 '+TILE+' '+HEIGHT+'">'+
    definitions+'<rect x="'+x+'" width="'+TILE+'" height="'+HEIGHT+'" fill="'+PAPER+'"/>'+
    farRange(x)+'<rect x="'+x+'" y="447" width="'+TILE+'" height="203" fill="url(#river)" opacity=".33"/>'+
    rippleTile(index)+art+'</svg>';
}
