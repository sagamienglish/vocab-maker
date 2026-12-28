export function installNotes({main,paper,copy,host,rows,key,filtered,prepare}){
const ns='http://www.w3.org/2000/svg'
const c=document.createElementNS(ns,'svg')
c.setAttribute('aria-hidden','true')
c.setAttribute('preserveAspectRatio','none')
c.setAttribute('fill','none')
c.setAttribute('stroke-linejoin','round')
c.id='noteCanvas';copy.before(c)
const root=host.attachShadow({mode:'open'})
root.innerHTML=`<style>
*{box-sizing:border-box}button{font:bold 14px system-ui;color:#174854;border:0;cursor:pointer;background:transparent;min-width:37px;height:41px;border-radius:22px;padding:0 8px;touch-action:manipulation}button:hover,button.on{background:#47c3ed}button:disabled{opacity:.35}@media(prefers-reduced-motion:no-preference){button:enabled:active{scale:.96;translate:0 1px}}svg{vertical-align:middle;width:23px;height:23px}
#tools{background:#9ae3ef;border:2px solid #54cbdd;border-radius:30px;padding:2px;display:flex;align-items:center}#tools button{padding:0 6px}i{display:block;width:19px;height:19px;border-radius:50%;margin:auto}.pick i{outline:3px solid white}#menu{position:fixed;z-index:8;max-width:95vw;border-radius:20px;box-shadow:0 9px 32px #11334433;background:white;padding:9px;display:grid;grid-template-columns:repeat(var(--n),auto)}#menu:empty{display:none}#menu button{text-align:left;padding:0 14px;color:#116293;font-weight:500}#menu .on{background:#e3f5fa}#menu svg{width:48px}
aside{text-align:center;font-size:13px;padding:12px 6px 0;color:#47666c}#done{background:#155563;color:white}#move.on{background:#145663;color:white}
#tools button:nth-child(-n+3) svg{width:28px;height:28px}#tools button:nth-child(-n+3){width:43px}#menu strong{font-size:15px}#move{width:42px;height:42px;background:#48646c;color:white;border:2px solid #54dfbe;display:grid;place-items:center;padding:0}
#move.on{background:#087765;box-shadow:0 0 0 3px #8af4d7}
#priority{border:1px solid #b8ced2;background:#e8f0f1;white-space:nowrap;font-size:12px;padding:0 9px}#priority.on{background:#155563;color:white}
#move svg{width:26px;height:26px}
:host{display:flex;align-items:center;gap:7px;justify-content:center;flex-wrap:wrap}
[hidden]{display:none!important}
#done.launch{background:#698899;border:2px solid #67d6fb;width:42px;height:42px;display:grid;place-items:center;padding:0}
#done.launch svg{width:24px;height:24px}
aside:not(:empty){position:fixed;top:var(--barH);background:white;padding:8px;box-shadow:0 2px 6px #0002}
aside:empty{display:none}
@media(max-width:520px){#tools button{min-width:0;width:8vw!important;padding:0}#tools svg{max-width:90%}}
#menu:has(i){background:#e9edef}#menu button[aria-label="#ffffff"] i{box-shadow:inset 0 0 0 1px #b6bfc6}
</style><button id=move aria-label="移動"><svg viewBox="0 0 28 28" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><rect x="3.5" y="3" width="15" height="10" rx="1.7"/><path fill="currentColor" stroke="#48646c" stroke-width="1" d="M13 26 6 19a1.8 1.8 0 0 1 2.3-2.7l2.4 1.6V8a1.9 1.9 0 0 1 3.8 0v5a1.8 1.8 0 0 1 3.5.6v.6a1.8 1.8 0 0 1 3.4.8v.8a1.75 1.75 0 0 1 3.4.8v3.1c0 2.6-1.5 4.6-2.6 6.3Z"/></svg></button><div id=tools></div><button id=done aria-label="書き込む"></button><button id=priority aria-label="ペン優先モード" aria-pressed="false">ペン優先 OFF</button><div id=menu></div><aside></aside>`
const $=q=>root.querySelector(q),tools=$('#tools'),menu=$('#menu')
const storageKey=key+'notes1'
const priorityKey='vocab-maker:note-pen-priority'
const ipad=/iPad/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
let penPriority=ipad
try{const saved=localStorage.getItem(priorityKey);if(saved==='on'||saved==='off')penPriority=saved==='on'}catch{}
// Handwritten notes are device-local and can exceed LocalStorage's quota.
// Keep the old per-deck key, migrate only committed data, and leave any
// conflicting legacy value intact rather than deleting it.
const dbName='vocab-maker-notes',dbStore='notes',dbMarker='vocab-maker:notes-idb-ready'
let notesDb=null,notesReady=false,notesBlocked=false,saveVersion=0
function readLegacy(k){
 try{const raw=localStorage.getItem(k);if(raw===null)return null
  const value=JSON.parse(raw);return Array.isArray(value)?{raw,value}:null
 }catch{return null}
}
function legacyKeys(){
 try{return Array.from({length:localStorage.length},(_,i)=>localStorage.key(i)).filter(k=>k?.startsWith('vocab:')&&k.endsWith(':notes1'))}
 catch{return []}
}
function openNotesDb(){
 return new Promise((resolve,reject)=>{
  let request,finished=false
  const timer=setTimeout(()=>fail(Error('IndexedDB timeout')),2500)
  function fail(error){if(finished)return;finished=true;clearTimeout(timer);reject(error)}
  try{request=indexedDB.open(dbName,1)}catch(e){fail(e);return}
  request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains(dbStore))db.createObjectStore(dbStore)}
  request.onerror=()=>fail(request.error)
  request.onblocked=()=>fail(Error('IndexedDB blocked'))
  request.onsuccess=()=>{
   const db=request.result
   if(finished){db.close();return}
   finished=true;clearTimeout(timer);db.onversionchange=()=>db.close();resolve(db)
  }
 })
}
function migrateDeck(db,k){
 const legacy=readLegacy(k)
 return new Promise((resolve,reject)=>{
  let tx
  try{tx=db.transaction(dbStore,'readwrite')}catch(e){reject(e);return}
  const store=tx.objectStore(dbStore),request=store.get(k)
  let value=[],copied=false
  request.onsuccess=()=>{
   const existing=request.result
   if(existing!==undefined){
    if(!Array.isArray(existing)){tx.abort();return}
    value=existing
    // Clear a leftover duplicate from a successful migration, but not
    // an independently changed value from a still-open older app tab.
    copied=!!legacy&&JSON.stringify(existing)===JSON.stringify(legacy.value)
   }else if(legacy){value=legacy.value;store.put(value,k);copied=true}
  }
  tx.onabort=()=>reject(tx.error||Error('Notes read aborted'))
  tx.oncomplete=()=>{
   if(copied)try{if(localStorage.getItem(k)===legacy.raw)localStorage.removeItem(k)}catch{}
   resolve(value)
  }
 })
}
async function initializeNotes(){
 try{
  notesDb=await openNotesDb()
  lines=await migrateDeck(notesDb,storageKey)
  try{localStorage.setItem(dbMarker,'1')}catch{}
  // Free the old allowance on other decks without delaying this deck.
  for(const k of legacyKeys())if(k!==storageKey)migrateDeck(notesDb,k).catch(()=>{})
 }catch{
  notesDb?.close();notesDb=null
  lines=readLegacy(storageKey)?.value||[]
  // If IndexedDB was used before, never overwrite inaccessible notes
  // with a new empty LocalStorage record.
  try{notesBlocked=localStorage.getItem(dbMarker)==='1'}catch{notesBlocked=true}
 }
 notesReady=true;bar();resize()
}

let warning
function message(text){$('aside').textContent=text;clearTimeout(warning);warning=setTimeout(()=>$('aside').textContent='',4500)}
let lines=[],undo=[],redo=[],tool=-1,erase=0,straight=false,mixed=false,boxes=[],active=null,start,prev
const colors=[['#d12339','#273644','#145ed6'],['#fff000','#17dff7','#3bf68d']],idx=[1,0],widths=[1,2,2],sizes=[[1,1.8,3,5,8],[6,10,15,20,26],[6,12,20,32,48]]
const prefKey='sagami:note-tools:v1'
try{
 const v=JSON.parse(localStorage.getItem(prefKey))
 for(const k of [0,1]){
  const palette=v?.colors?.[k]
  if(Array.isArray(palette)&&palette.length===3&&palette.every(c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c)))colors[k]=palette
  if([0,1,2].includes(v?.idx?.[k]))idx[k]=v.idx[k]
  if([0,1,2,3,4].includes(v?.widths?.[k]))widths[k]=v.widths[k]
 }
}catch{}
let lastPrefs=JSON.stringify({colors,idx,widths})

const svg=s=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">'+s+'</svg>'
const icon=['M3 21l5-1L21 7l-4-4L4 16zM4 16l4 4M14 6l4 4','M4 17L16 3l6 5-12 13zM3 21h6M8 13l6 5','M3 15L14 3l7 6-11 12H9zM8 10l7 6M8 21h13','M2 7h20v10H2zM6 7v4M10 7v2M14 7v4M18 7v2','M2 14Q7 4 12 12T22 10','M9 5L3 11l6 5M4 11h11q7 0 5 7','M15 5l6 6-6 5M20 11H9q-7 0-5 7'].map(d=>svg('<path d="'+d+'"/>'))
function penIcons(){
 const [p,m]=colors.map((palette,k)=>palette[idx[k]])
 return [
 svg(`<g transform="rotate(42 12 12)" stroke="#17394a" stroke-width="1.05"><rect x="9.4" y=".5" width="5.2" height="16" rx=".7" fill="${p}"/><path fill="white" d="M9.4 16h5.2L12 23.6Z"/><path fill="${p}" d="M10.9 20.4h2.2L12 23.6Z"/><path stroke="#fff7" d="M10.9 2v12"/></g>`),
 svg(`<g transform="rotate(42 12 12)" stroke="#17394a" stroke-width="1.05"><rect x="8.6" y=".7" width="6.8" height="14" rx="1" fill="${m}"/><path fill="white" d="M8.6 14h6.8l-1.5 5h-3.8Z"/><path fill="${m}" d="M10.4 19h3.2v2.4l-3.2 2Z"/><path stroke="#fff8" d="M10.2 2.6v9"/></g>`),
 svg('<g stroke-width="1.1"><rect x="9" y="4" width="9" height="17" rx="1.8" fill="white"/><path fill="#223e50" d="M9 10h9v10q0 1-1 1h-7q-1 0-1-1Z"/><path stroke-dasharray="1 3" d="M6 14H4V1h11"/></g>')]
}
function clearInk(){
 if(!lines.length)return
 checkpoint();lines=[];save()
}
function btn(parent,label,html,fn,on=false){const b=document.createElement('button');b.title=label;b.setAttribute('aria-label',label);b.innerHTML=html;b.onclick=()=>fn(b);b.classList.toggle('on',on);parent.append(b);return b}
let opener=null
function close(){opener?.setAttribute('aria-expanded','false');opener=null;menu.replaceChildren()}
document.addEventListener('pointerdown',e=>{if(!e.composedPath().some(node=>node===menu||node===tools))close()})
function pop(b,n,list){
 if(opener===b)return close()
 close();opener=b;b.setAttribute('aria-expanded','true');menu.style.setProperty('--n',n);for(const [l,h,f,on] of list)btn(menu,l,h,()=>{close();f();bar()},on)
const r=b.getBoundingClientRect();menu.style.top=r.bottom+9+'px';menu.style.left=Math.max(6,Math.min(innerWidth-menu.offsetWidth-6,r.left+r.width/2-menu.offsetWidth/2))+'px'}
function save(){
 const version=++saveVersion
 const failed=()=>{if(version===saveVersion)message('書き込みを保存できません。端末の空き容量をご確認ください')}
 if(notesDb){
  try{
   const tx=notesDb.transaction(dbStore,'readwrite')
   tx.onabort=failed
   // put() clones the current snapshot immediately; transactions on the
   // same store commit in order, including rapid consecutive strokes.
   tx.objectStore(dbStore).put(lines,storageKey)
  }catch{failed()}
 }else if(!notesBlocked){
  try{localStorage.setItem(storageKey,JSON.stringify(lines,(_,v)=>typeof v==='number'?+v.toFixed(5):v))}catch{failed()}
 }else failed()
 bar();draw()
}
function checkpoint(){undo.push(structuredClone(lines));if(undo.length>25)undo.shift();redo=[]}
function bar(){
 if(tool===2&&!lines.length)tool=0
 const settings=JSON.stringify({colors,idx,widths})
 if(settings!==lastPrefs){
  try{localStorage.setItem(prefKey,settings);lastPrefs=settings}catch{}
 }
 tools.replaceChildren();tools.hidden=tool<0;tools.style.display=tool<0?'none':'flex';$('#move').setAttribute('aria-pressed',tool<0);$('#move').classList.toggle('on',tool<0);$('#done').innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#67d6fb" d="M2 22l2-8L16 2q1-1 2 0l4 4q1 1 0 2L10 20Z"/><path fill="white" d="M4 20l1.3-5.1 3.8 3.8Z"/></svg>'
 $('#done').classList.toggle('launch',tool<0)
 $("#done").hidden=tool>=0
 $('#done').disabled=!notesReady
 $('#move').hidden=tool<0
 $('#priority').hidden=tool<0||!navigator.maxTouchPoints
 $('#priority').classList.toggle('on',penPriority)
 $('#priority').setAttribute('aria-pressed',String(penPriority))
 $('#priority').textContent='ペン優先 '+(penPriority?'ON':'OFF')
 c.style.touchAction=tool>=0&&!penPriority?'pinch-zoom':'pan-y pinch-zoom'
 host.parentElement.classList.toggle('noting',tool>=0)
 main.classList.toggle('noting',tool>=0)
 c.style.pointerEvents=tool<0?'none':'auto'
 if(tool<0)return
 const pens=penIcons()
 ;['鉛筆','蛍光ペン','消しゴム'].forEach((l,i)=>btn(tools,l,pens[i],b=>{
 if(tool!==i){tool=i;close();bar();return}
 if(i===2)pop(b,1,[...['ピクセル消しゴム','オブジェクト消しゴム'].map((v,j)=>[v,v,()=>erase=j,erase===j]),['全消し','全消し',clearInk]])
 if(i!==2)close()
 },tool===i).disabled=i===2&&!lines.length)
 btn(tools,'直線',svg('<g stroke-width="1.15"><rect x="1" y="7" width="22" height="10" rx="1" fill="white"/><path d="M4 7v4m3-4v2m3-2v4m3-4v2m3-2v4m3-4v2"/></g>'),()=>{straight=!straight;close();bar()},straight)
 btn(tools,'太さ',straight?svg('<path d="M2 12H22"/>'):icon[4],b=>pop(b,1,sizes[tool].map((v,i)=>[v+'px','<svg viewBox="0 0 48 22"><path d="'+(straight?'M3 11H45':'M3 12Q13 3 23 12T45 10')+'"  stroke="#284654" fill="none" stroke-width="'+(i*1.6+1)+'"/></svg>',()=>widths[tool]=i,widths[tool]===i])))
 const k=tool===1?1:0,dot=v=>'<i style="background:'+v+'"></i>'
 colors[k].forEach((v,j)=>{let b=btn(tools,'色 '+(j+1),dot(v),b=>{
 if(idx[k]===j&&tool!==2)pop(b,4,['#17242c','#ffffff','#e71e42','#ff851a','#fff000','#7de441','#15be76','#1dddff','#1462da','#7940bc','#fa71bb','#965439'].map(a=>[a,dot(a),()=>colors[k][j]=a]))
 else{close();idx[k]=j;tool=k;bar()}
 });b.classList.toggle('pick',idx[k]===j&&tool!==2)})
 ;[undo,redo].forEach((stack,i)=>btn(tools,i?'やり直す':'元に戻す',icon[5+i],()=>{close();(i?undo:redo).push(lines);lines=stack.pop();save()}).disabled=!stack.length)
}
$('#done').onclick=$('#move').onclick=()=>{if(!notesReady||active!=null||touches.size)return;if(notesBlocked){message('書き込みを読み込めません。ページを開き直してください');return;}if(tool<0){prepare()}tool=tool<0?0:-1;bar();resize()}
$('#priority').onclick=()=>{if(active!=null||touches.size)return;penPriority=!penPriority;try{localStorage.setItem(priorityKey,penPriority?'on':'off')}catch{};bar()}
let current=null,scale
function resize(){if(active!=null)return;let r=c.getBoundingClientRect();if(!r.width||!r.height)return;mixed=filtered();scale=r.width/1100;c.setAttribute('viewBox','0 0 1100 '+r.height/scale)
 paths=new WeakMap()
 boxes=[];for(let [id,el] of rows.entries()){let b=el.getBoundingClientRect();boxes[id]=[(b.left-r.left)/scale,(b.top-r.top)/scale,b.width/scale,b.height/scale]}draw()}
const visible=l=>l.id==null?!mixed:!!boxes[l.id]?.[2]
function points(l){if(l.id==null)return l.p;const [x,y,w,h]=boxes[l.id];return l.p.map(([a,b])=>[x+a*w,y+b*h])}
function anchor(l,p){const id=boxes.findIndex(([x,y,w,h])=>p.every(([a,b])=>a>=x&&a<=x+w&&b>=y&&b<=y+h))
 if(id<0)return {...l,id:null,p};const [x,y,w,h]=boxes[id];return {...l,id,p:p.map(([a,b])=>[(a-x)/w,(b-y)/h])}}
// Smooth only the displayed path. Keep original samples for erasing and storage.
let paths=new WeakMap()
function strokeData(p){
 const last=p.at(-1)
 let d='M'+p[0].join(' ')
 if(p.length===1)return d+'h0.001'
 for(let i=1;i<p.length-1;i++){
  const [x,y]=p[i], [nx,ny]=p[i+1], [px,py]=p[i-1]
  // Keep deliberate corners and reversals sharp.
  if((x-px)*(nx-x)+(y-py)*(ny-y)<=0)d+='L'+x+' '+y
  else d+='Q'+x+' '+y+' '+(x+nx)/2+' '+(y+ny)/2
 }
 return d+'L'+last.join(' ')
}
function draw(){
 let next=c.firstChild
 for(const l of lines){
  if(!l.p.length||(!visible(l)&&l!==current))continue
  let path=paths.get(l)
  if(!path){
   path=document.createElementNS(ns,'path')
   path.setAttribute('stroke',l.color)
   path.setAttribute('stroke-opacity',l.opacity===0.82 ? 1 : l.opacity)
   path.setAttribute('stroke-width',l.width)
   path.setAttribute('stroke-linecap',l.cap)
   path.setAttribute('d',strokeData(points(l)))
   paths.set(l,path)
  }else if(l===current)path.setAttribute('d',strokeData(l.p))
  if(path!==next)c.insertBefore(path,next)
  next=path.nextSibling
 }
 while(next){const old=next;next=old.nextSibling;old.remove()}
}
function segment(a,b){let n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/2)||1;return Array.from({length:n},(_,j)=>a.map((v,i)=>v+(b[i]-v)*(j+1)/n))}
function point(e){let r=c.getBoundingClientRect();return [(e.clientX-r.left)/scale,(e.clientY-r.top)/scale]}
function eraseAt([x,y]){lines=lines.flatMap(l=>{if(!visible(l))return [l];let groups=[[]],hit=false
 for(let p of l.p){let [a,b]=p;if(l.id!=null){let [u,v,w,h]=boxes[l.id];a=u+a*w;b=v+b*h}
 if(Math.hypot(x-a,y-b)<(sizes[2][widths[2]]+l.width)/2){hit=true;if(erase)return [];if(groups.at(-1).length)groups.push([])}else groups.at(-1).push(p)}
 return hit?groups.filter(g=>g.length).map(p=>({...l,p})):[l]})}
// Keep a touch stroke provisional until the finger lifts; a second touch
// turns it into navigation and restores ink (including eraser changes).
const touches=new Map()
let activeType=null,touchSnapshot=null,gesture=false,center=null
function capture(e){try{c.setPointerCapture(e.pointerId)}catch{}}
function restoreTouch(){
 if(activeType!=='touch'||!touchSnapshot)return
 lines=touchSnapshot.lines;undo=touchSnapshot.undo;redo=touchSnapshot.redo
 active=null;activeType=null;current=null;touchSnapshot=null
 paths=new WeakMap();draw()
}
function touchCenter(){
 const a=[...touches.values()]
 return a.length<2?null:{x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2,d:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)}
}
c.onpointerdown=e=>{
 if(tool<0)return
 if(e.pointerType==='touch'){
  if(penPriority||activeType==='pen'||activeType==='mouse')return
  touches.set(e.pointerId,{x:e.clientX,y:e.clientY});capture(e)
  if(touches.size>1||gesture){restoreTouch();gesture=true;center=touchCenter();return}
 }else if(active!=null||gesture)return
 if(active!=null)return
 e.preventDefault()
 active=e.pointerId;activeType=e.pointerType;capture(e)
 if(activeType==='touch')touchSnapshot={lines:structuredClone(lines),undo:undo.slice(),redo:redo.slice()}
 checkpoint();start=prev=point(e)
 if(tool===2)eraseAt(start);else lines.push(current={color:colors[tool][idx[tool]],width:sizes[tool][widths[tool]],opacity:tool===1 ? 0.43 : 1,cap:tool===1?'square':'round',p:[start]});draw()
}
c.onpointermove=e=>{
 if(touches.has(e.pointerId)){
  touches.set(e.pointerId,{x:e.clientX,y:e.clientY})
  if(gesture){
   const next=touchCenter()
   // Native pinch zoom remains available; when the fingers translate
   // together, pan the document instead of leaving marks.
   if(center&&next&&Math.abs(next.d-center.d)<12)window.scrollBy(center.x-next.x,center.y-next.y)
   center=next;return
  }
 }
 if(e.pointerId!==active)return
 let p=point(e)
 if(straight&&tool!==2&&Math.abs(p[1]-start[1])<=Math.abs(p[0]-start[0])*Math.tan(Math.PI/36))p[1]=start[1]
 if(tool===2)segment(prev,p).forEach(eraseAt);else {let l=lines.at(-1);l.p=straight?[start,...segment(start,p)]:l.p.concat(segment(prev,p))}
 prev=p;draw()
}
function endPointer(e){
 if(touches.delete(e.pointerId)){
  if(gesture){center=touchCenter();if(!touches.size){gesture=false;center=null}return}
  if(e.type!=='pointerup'&&e.pointerId===active){restoreTouch();return}
 }
 if(e.pointerId!==active)return
 active=null;activeType=null;current=null;touchSnapshot=null
 if(tool!==2){let l=lines.pop();let a=anchor(l,l.p);if(!mixed||a.id!=null)lines.push(a);else message('余白への書き込みは全語・元の順番でできます')}
 save()
}
c.onpointerup=c.onpointercancel=c.onlostpointercapture=endPointer
bar();new ResizeObserver(resize).observe(paper);initializeNotes()
let frame
function refresh(){cancelAnimationFrame(frame);frame=requestAnimationFrame(resize)}
new MutationObserver(refresh).observe(paper,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']})
paper.addEventListener('animationend',refresh)
window.addEventListener('resize',refresh);window.addEventListener('notesReflow',refresh)

c.addEventListener('touchstart',e=>{if(e.changedTouches[0]?.touchType==='stylus'&&e.cancelable)e.preventDefault()},{passive:false})

return ()=>{if(tool>=0){restoreTouch();touches.clear();gesture=false;center=null;tool=-1;bar()}close()}
}
