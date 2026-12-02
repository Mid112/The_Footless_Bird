const siteRoot = new URL('../', import.meta.url);
const siteUrl = path => new URL(path, siteRoot).href;
const $ = (selector, root = document) => root.querySelector(selector);
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shapes = {
 play:'<path d="m7 4 13 8-13 8z" fill="currentColor" stroke="none"/>', pause:'<path d="M7 5v14m10-14v14" stroke-width="4"/>',
 prev:'<path d="M5 5v14m13-13-9 6 9 6z"/>',next:'<path d="M19 5v14M6 6l9 6-9 6z"/>',
 book:'<path class="bookmark" d="M6 4h12v16l-6-4-6 4z"/>',focus:'<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
};
function icon(key){return '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+shapes[key]+'</svg>'}
const json = async url => {const response=await fetch(url);if(!response.ok)throw Error('Reading unavailable');return response.json()};
const read = (key,fallback) => {try{return JSON.parse(localStorage.getItem('ow.'+siteRoot.pathname+':'+key)??'null')??fallback}catch{return fallback}};
function store(key,value){try{localStorage.setItem('ow.'+siteRoot.pathname+':'+key,JSON.stringify(value));return true}catch{notify('Your browser could not save this change.');return false}}
let noticeTimer;
function notify(message){$('#notice').textContent=message;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('#notice').textContent='',3900)}
const [collection,baseQueue] = await Promise.all([json(siteUrl('data/collection.json')),json(siteUrl('data/scroll.json'))]);
const themes = new Map(collection.sections.map(s=>[s.id,s.title]));
const seedEntries = collection.sections.flatMap(s=>s.entries.map(e=>({...e,section:s.id,full:e.passages.map(p=>p.text).join('\n\n')})));
let entries,queue;
function refresh(){
 const users=read('additions',[]).filter(x=>x&&typeof x.text==='string'&&themes.has(x.section));
 entries=[...seedEntries,...users.map(x=>({...x,full:x.text,kind:'Personal passage',spoken_summary:x.summary}))];
 queue=[...baseQueue];
 for(const x of users){
  const nearby=queue.findLastIndex(q=>q.section===x.section);
  queue.splice(nearby+1,0,{...x,credit:x.speaker||'Personal collection',kind:'Personal passage'});
 }
}
refresh();
const modal=$('#modal'),body=$('#dialog-body');
let stopHook=()=>{},modalCleanup=()=>{},modalReturn;
const voice=new Audio();
let token=0,channel='',paused=false,synth=null,continuation=null;
function stop(){
 token++;voice.onended=null;voice.onerror=null;voice.pause();voice.removeAttribute('src');if(synth)window.speechSynthesis?.cancel();
 synth=null;channel='';paused=false;continuation=null;stopHook();
}
function playAudio(id,key,text,onEnd){
 if(channel===id){
  if(paused){paused=false;if(synth)window.speechSynthesis.resume();else voice.play().catch(()=>{stop();notify('Playback could not resume.')})}
  else{paused=true;if(synth)window.speechSynthesis.pause();else voice.pause()}
  stopHook();return;
 }
 stop();const active=token;channel=id;continuation=onEnd;stopHook();
 function done(){if(active!==token)return;const next=continuation;stop();next?.()}
 function fallback(){if(active!==token)return;voice.onerror=null;voice.onended=null;
  if(!('speechSynthesis' in window)){stop();notify('Speech for this passage is unavailable in this browser.');return}
  synth=new SpeechSynthesisUtterance(text);synth.lang='en-US';synth.rate=.94;synth.onend=done;
  synth.onerror=()=>{if(active===token){stop();notify('Your browser could not read this passage aloud.')}};
  speechSynthesis.speak(synth);
 }
 if(!key){fallback();return}
 voice.onended=done;voice.onerror=fallback;voice.src=siteUrl('assets/audio/'+encodeURIComponent(key)+'.mp3');
 voice.play().catch(()=>{if(active===token&&!synth)fallback()});
}
function showDialog(html){modalReturn=document.activeElement;stop();body.innerHTML=html;modal.setAttribute('aria-labelledby','dialog-title');if(!modal.open)modal.showModal();modal.scrollTop=0}
$('.close').onclick=()=>modal.close();modal.onclick=e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}};
modal.onclose=()=>{modalCleanup();modalCleanup=()=>{};stop();modalReturn?.focus()};
function options(){return [...themes].map(([id,name])=>'<option value="'+esc(id)+'">'+esc(name)+'</option>').join('')}
function marked(id){return read('marks',[]).includes(id)}
function mark(id){const a=new Set(read('marks',[]));a.has(id)?a.delete(id):a.add(id);return store('marks',[...a])}
let updatePage=()=>{}, showNew=()=>{};
function details(id){
 const e=entries.find(x=>x.id===id), q=queue.find(x=>x.id===id);if(!e)return;
 const isNote=/notes|plot note/i.test(e.kind);
 const reflection=q?.summary||e.spoken_summary;
 const reflectionKey=q?.noteKey||'note-'+id;
 showDialog('<div class="eyebrow">'+esc(themes.get(e.section))+'</div><h2 id="dialog-title">'+esc(e.title)+'</h2><p class="help">'+esc([e.kind,e.speaker||e.attribution,e.chapter?'Chapter '+e.chapter:''].filter(Boolean).join(' · '))+'</p><div class="full-text">'+esc(e.full)+'</div>'+
 (reflection?'<h3>Reflection</h3><p>'+esc(reflection)+'</p>':'')+
 '<div class="buttonrow"><button class="outline" id="read-original">Listen to passage</button>'+(reflection?'<button class="outline" id="read-note">Listen to reflection</button>':'')+
 (q?'<a class="outline" href="'+siteUrl('?passage='+encodeURIComponent(id))+'">Open on scroll</a>':'')+'<button class="outline" id="mark-entry"></button></div>');
 const original=$('#read-original'),note=$('#read-note'),bookmark=$('#mark-entry');
 original.onclick=()=>playAudio('entry-full',e.custom||isNote?null:'full-'+id,e.full);
 if(note)note.onclick=()=>playAudio('entry-note',e.custom?null:reflectionKey,reflection);
 const update=()=>{original.textContent=channel==='entry-full'?(paused?'Resume passage':'Pause passage'):'Listen to passage';if(note)note.textContent=channel==='entry-note'?(paused?'Resume reflection':'Pause reflection'):'Listen to reflection';bookmark.textContent=marked(id)?'Bookmarked':'Bookmark'};
 bookmark.onclick=()=>{mark(id);update();updatePage()};const prev=stopHook;stopHook=()=>{prev();update()};modalCleanup=()=>{stopHook=prev};update();
}
$('#add').onclick=()=>{
 showDialog('<div class="eyebrow">Personal collection</div><h2 id="dialog-title">Add a quote</h2><form><label class="field">Passage<textarea name="quote" required maxlength="4000"></textarea></label><label class="field">Title <input name="title" maxlength="85" placeholder="A few words to find it again"></label><div class="form-pair"><label class="field">Theme<select name="theme">'+options()+'</select></label><label class="field">Speaker <input name="speaker" maxlength="70" placeholder="If known"></label></div><label class="field">Spoken reflection <textarea name="summary" maxlength="2000" placeholder="Optional"></textarea></label><p class="help">Added passages join the scroll and are saved in this browser.</p><button class="primary">Save quote</button></form>');
 $('form',body).onsubmit=e=>{e.preventDefault();const f=e.currentTarget,d=new FormData(f),text=String(d.get('quote')).trim();if(!text){f.elements.quote.setCustomValidity('Enter the passage.');f.elements.quote.reportValidity();f.elements.quote.oninput=()=>f.elements.quote.setCustomValidity('');return}
 const x={id:'own-'+crypto.randomUUID(),custom:true,title:String(d.get('title')).trim()||text.split(/\s+/).slice(0,7).join(' '),text,speaker:String(d.get('speaker')).trim(),summary:String(d.get('summary')).trim(),section:String(d.get('theme'))};
 if(!store('additions',[...read('additions',[]),x]))return;refresh();modal.close();updatePage();showNew(x.id);notify('Quote added to your collection.');
 };
};
window.addEventListener('pagehide',stop);
const page=document.body.dataset.page;
if(page==='scroll')await scrollPage();
if(page==='collection')archivePage();
if(page==='guide')await guidePage();
async function scrollPage(){
 const host=$('#landscape'),canvas=$('#canvas'),poem=$('#poem'),prefers=matchMedia('(prefers-reduced-motion: reduce)');
 let landscape,drift=read('drift',!prefers.matches),x=0,goal=0,seen='',last=0,hold=performance.now()+2000,drag=null;
 const STEP=520,mod=(v,n)=>(v%n+n)%n;
 const start=queue.findIndex(item=>item.id===new URLSearchParams(location.search).get('passage'));if(start>=0)x=goal=start*STEP;
 const at=()=>queue[mod(Math.round(x/STEP),queue.length)];
 const prev=$('#prev'),next=$('#next'),listen=$('#listen'),save=$('#save'),toggle=$('#drift'),focus=$('#focus');
 prev.innerHTML=icon('prev');next.innerHTML=icon('next');save.innerHTML=icon('book');focus.innerHTML=icon('focus');
 function controls(){listen.innerHTML=icon(channel==='scroll'&&!paused?'pause':'play')+'<span>'+(channel==='scroll'?(paused?'Resume':'Pause'):'Listen')+'</span>';toggle.setAttribute('aria-pressed',String(drift));save.setAttribute('aria-pressed',String(marked(at().id)))}
 function render(force=false){const q=at();if(!force&&seen===q.id)return;seen=q.id;
  const shown=q.text.length>260?q.text.slice(0,245).replace(/\s+\S*$/,'')+'…':q.text;
  $('#quote').textContent=q.kind==='Reflection'?shown:'“'+shown+'”';$('#credit').textContent=q.credit;$('#theme').textContent=themes.get(q.section);$('#current').textContent=q.title;
  $('#counter').textContent='Passage '+String(mod(Math.round(x/STEP),queue.length)+1).padStart(2,'0')+' / '+queue.length;
  poem.classList.toggle('reduced-type',shown.length>148);poem.classList.remove('change');void poem.offsetWidth;poem.classList.add('change');controls();
 }
 function jump(n,instant=false){goal=n*STEP;hold=performance.now()+750;if(instant||prefers.matches){x=goal;landscape?.moveTo(x);render(true)}}
 function step(n){stop();jump(Math.round(goal/STEP)+n)}
 function startListen(){const q=at();playAudio('scroll',q.lineKey,q.text,()=>{jump(Math.round(x/STEP)+1,true);startListen()})}
 listen.onclick=startListen;stopHook=controls;prev.onclick=()=>step(-1);next.onclick=()=>step(1);
 save.onclick=()=>{mark(at().id);controls()};$('#current').onclick=()=>details(at().id);
 toggle.onclick=()=>{drift=!drift;store('drift',drift);hold=performance.now()+800;controls()};
 function toggleFocus(){document.body.classList.toggle('focus-view');const on=document.body.classList.contains('focus-view');focus.setAttribute('aria-label',on?'Exit focus view':'Enter focus view');focus.setAttribute('aria-pressed',String(on))}
 focus.onclick=toggleFocus;
 window.addEventListener('keydown',e=>{if(modal.open||['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}if(e.key==='Escape'&&document.body.classList.contains('focus-view'))toggleFocus()});
 canvas.addEventListener('pointerdown',e=>{if(e.target.closest('button')||e.button!==0)return;drag={px:e.clientX,origin:x};canvas.setPointerCapture(e.pointerId);canvas.classList.add('dragging')});
 canvas.addEventListener('pointermove',e=>{if(!drag)return;const d=(drag.px-e.clientX)*900/Math.max(320,canvas.clientWidth);if(channel==='scroll'&&Math.abs(d)>8)stop();goal=drag.origin+d;hold=performance.now()+1800});
 function release(){drag=null;canvas.classList.remove('dragging')}canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);
 canvas.addEventListener('wheel',e=>{if(e.ctrlKey)return;e.preventDefault();if(channel==='scroll')stop();goal+=(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*(e.deltaMode===1?15:1);hold=performance.now()+1200},{passive:false});
 updatePage=()=>render(true);showNew=id=>jump(queue.findIndex(q=>q.id===id),true);render();
 try{const m=await import('./landscape.js');landscape=m.mountLandscape(host);landscape.moveTo(x)}catch{host.style.background='url("' + siteUrl('assets/ink-east.svg') + '") center bottom/cover no-repeat'}
 function frame(t){const dt=Math.min(65,t-last||0);last=t;if(!modal.open&&!document.hidden){if(drift&&!drag&&!channel&&t>hold)goal+=dt*.027;const old=x;x+=(goal-x)*(prefers.matches?1:1-Math.exp(-dt/75));if(Math.abs(old-x)>.008){landscape?.moveTo(x);render()}}requestAnimationFrame(frame)}requestAnimationFrame(frame);
}
function archivePage(){
 const sect=$('#section-filter'),type=$('#type-filter'),search=$('#search');let limit=20;
 sect.innerHTML='<option value="">All themes</option>'+options();
 function draw(){const needle=search.value.trim().toLowerCase();const found=entries.filter(e=>(!sect.value||e.section===sect.value)&&(!type.value||type.value==='mine'&&e.custom||type.value==='saved'&&marked(e.id)||type.value==='poems'&&/Verse|Poetic/.test(e.kind))&&(!needle||[e.title,e.full,e.spoken_summary,themes.get(e.section)].join(' ').toLowerCase().includes(needle)));
 $('#count').textContent=found.length+' '+(found.length===1?'entry':'entries');$('#entries').innerHTML=found.slice(0,limit).map(e=>'<button class="entry-card" data-id="'+esc(e.id)+'"><span class="micro">'+esc(themes.get(e.section))+' · '+esc(e.kind)+'</span><strong>'+esc(e.title)+'</strong><span>'+esc(e.full)+'</span></button>').join('')||'<p class="empty">No passages match this selection.</p>';$('#more').hidden=found.length<=limit;}
 $('#entries').onclick=e=>{const b=e.target.closest('[data-id]');if(b)details(b.dataset.id)};$('#more').onclick=()=>{limit+=24;draw()};for(const el of [sect,type,search])el.oninput=()=>{limit=20;draw()};updatePage=draw;showNew=()=>{sect.value='';type.value='mine';search.value='';draw()};draw();
}
async function guidePage() {
 const { lessons } = await json(siteUrl('data/guide.json'));
 const nav = $('#lessons');
 const article = $('#lesson');

 function chapterLink(source) {
  return source ? '<a class="source" target="_blank" rel="noopener noreferrer" href="' +
   esc(source.url) + '">' + esc(source.label) + '</a>' : '';
 }

 function passage(text, credit) {
  return '<blockquote class="guide-q"><p>“' + esc(text) + '”</p><cite>' +
   esc(credit) + '</cite></blockquote>';
 }

 nav.innerHTML = lessons.map(lesson =>
  '<a href="#' + esc(lesson.id) + '">' + esc(lesson.trait) +
  '<small>' + esc(lesson.title) + '</small></a>'
 ).join('');

 function draw() {
  stop();
  const lesson = lessons.find(item => item.id === location.hash.slice(1)) || lessons[0];
  for (const link of nav.querySelectorAll('a')) {
   if (link.hash === '#' + lesson.id) link.setAttribute('aria-current', 'location');
   else link.removeAttribute('aria-current');
  }
  const writings = lesson.voice.map(paragraph => '<p>' + esc(paragraph) + '</p>').join('');
  const links = [lesson.source, lesson.wording, lesson.related].filter(Boolean).map(chapterLink).join('');
  const companion = lesson.companion ? '<h3>Companion passage</h3>' +
   passage(lesson.companion.text, lesson.companion.credit) : '';
  article.innerHTML =
   '<div class="eyebrow">' + esc(lesson.trait) + '</div>' +
   '<h2>' + esc(lesson.title) + '</h2>' +
   '<button class="outline" id="lesson-audio">Listen to reading</button>' +
   '<div class="manual-letter">' + writings + '</div>' +
   '<div class="practice"><h3>Your next move</h3><p>' + esc(lesson.instruction) +
   '</p><p class="reflection">' + esc(lesson.question) + '</p></div>' +
   '<h3>From the novel</h3>' + passage(lesson.quote, lesson.credit) +
   '<div class="chapter-links">' + links + '</div>' + companion;

  const button = $('#lesson-audio');
  const fallback = [lesson.title + '.', ...lesson.voice, 'Your next move.', lesson.instruction,
   lesson.question, 'From the novel.', lesson.quote];
  if (lesson.companion) fallback.push('A companion passage.', lesson.companion.text);
  button.onclick = () => playAudio('lesson', 'guide-' + lesson.id, fallback.join('\n\n'));
  stopHook = () => {
   button.textContent = channel === 'lesson' ? (paused ? 'Resume reading' : 'Pause reading') : 'Listen to reading';
  };
 }
 window.addEventListener('hashchange', draw);
 draw();
}
