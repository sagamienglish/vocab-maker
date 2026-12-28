import {installNotes} from './notes.js?v=9'
import {groups,classify} from './parts.js?v=18'
const jaDots=t=>t.replace(/[.．・](?:[ 　]*[.．・]){2}|⋯/g,'…')
async function run(){
const speaker=document.createElement('button')
speaker.id='speaker'
const soundKey='sagami:vocab:sound'
let enabled=true,ctx,bus,noise,rip
try{enabled=localStorage.getItem(soundKey)!=='off'}catch{}
function stopVoice(){
 try{window.speechSynthesis?.cancel()}catch{}
}
function pronounce(...ids){
 if(!enabled)return
 stopVoice()
 try{
 const synth=window.speechSynthesis
 if(!synth||!window.SpeechSynthesisUtterance)return
 // Queue during the initiating gesture, including multi-row handwriting checks.
 const voice=synth.getVoices().find(v=>v.localService&&v.lang==='en-US')
 for(const id of ids){
 const text=words[id][0].replace(/…+|[.]{2,}|[()（）]/g,' ').replace(/\s+/g,' ').trim()
 if(!text)continue
 const utterance=new SpeechSynthesisUtterance(text)
 utterance.lang='en-US';utterance.rate=.92
 if(voice)utterance.voice=voice
 synth.speak(utterance)
 }
 }catch{}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopVoice()})
window.addEventListener('pagehide',stopVoice)
function icon(){
 speaker.title='効果音・英語の発音'+(enabled?'オン':'オフ')
 speaker.setAttribute('aria-label','効果音・英語の発音')
 speaker.setAttribute('aria-pressed',String(enabled))
 speaker.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h4l5-4v14l-5-4H3z"/><path d="'+(enabled?'M16 8q4 4 0 8M19 5q7 7 0 14':'M16 9l6 6m-6 0l6-6')+'"/></svg>'
}
function unlock(){
 if(!enabled)return
 try{
 if(!ctx){
 ctx=new (window.AudioContext||window.webkitAudioContext)()
 bus=ctx.createGain();bus.connect(ctx.destination)
 noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
 const data=noise.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 fetch('rip.mp3').then(r=>r.arrayBuffer()).then(a=>ctx.decodeAudioData(a)).then(b=>rip=b).catch(()=>{})
 }
 if(ctx.state!=='running')ctx.resume().catch(()=>{})
 }catch{}
}
for(const ev of ['pointerdown','touchend','keydown','click'])document.addEventListener(ev,unlock,true)
speaker.onclick=()=>{
 enabled=!enabled
 if(!enabled)stopVoice()
 try{localStorage.setItem(soundKey,enabled?'on':'off')}catch{}
 if(bus){bus.disconnect();bus=ctx.createGain();bus.connect(ctx.destination)}
 icon();unlock()
}
icon()
function sound(name,delay=0,rate=1){
 if(!enabled||!bus||!noise)return
 const start=ctx.currentTime+delay
 function play(src,d,g,wait=0,filter){
 const t=start+wait,vol=ctx.createGain()
 vol.gain.setValueAtTime(0,t);vol.gain.linearRampToValueAtTime(g,t+.006)
 vol.gain.exponentialRampToValueAtTime(.0001,t+d)
 ;(filter||src).connect(vol);vol.connect(bus);src.start(t);src.stop(t+d)
 }
 function tone(h,d=.26,g=.065,w=0){
 const s=ctx.createOscillator();s.frequency.value=h;play(s,d,g,w)
 }
 function paper(h,d,g,w=0){
 const s=ctx.createBufferSource(),f=ctx.createBiquadFilter()
 s.buffer=noise;f.type='bandpass';f.frequency.value=h;f.Q.value=.74;s.connect(f);play(s,d,g,w,f)
 }
 switch(name){
 case 'mixPaper':{
 if(delay===0)sound('mixPaper',.21)
 const d=delay?.29:.23,buf=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*d),ctx.sampleRate)
 const samples=buf.getChannelData(0)
 let low=0,mid=0
 for(let i=0;i<samples.length;i++){
 const u=i/samples.length,n=Math.random()*2-1
 low+=.055*(n-low);mid+=.31*(n-mid)
 samples[i]=Math.sin(Math.PI*u)**1.45*(.32*low+.13*(mid-low)+.012*n)*(.85+.15*Math.sin(37*u))
 }
 const src=ctx.createBufferSource();src.buffer=buf;src.connect(bus);src.start(start)
 break
 }
 case 'slideSheet':case 'dealSheet':{
 // Soft sliding friction, a brief flutter and a muted edge landing.
 const deal=name==='dealSheet'
 const length=deal?.49:.37
 const buf=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*length),ctx.sampleRate)
 const data=buf.getChannelData(0)
 let low=0,mid=0
 for(let i=0;i<data.length;i++){
 const t=i/ctx.sampleRate,u=t/length,n=Math.random()*2-1
 low+=.065*(n-low);mid+=.36*(n-mid)
 const rub=Math.sin(Math.PI*u)**1.6*(.84+.09*Math.sin(91*t)+.07*Math.sin(162*t))
 const edge=deal?Math.exp(-((u-.79)**2)/.00085)+.4*Math.exp(-((u-.89)**2)/.0005):0
 data[i]=rub*(.44*low+.29*(mid-low)+.045*n)+edge*(.75*low+.11*n)
 }
 const src=ctx.createBufferSource();src.buffer=buf
 play(src,length,deal?.49:.34)
 break
 }
 case 'tear':
 if(rip){const s=ctx.createBufferSource();s.buffer=rip;const v=ctx.createGain();v.gain.value=.4;s.connect(v);v.connect(bus);s.start(start)}
 else for(let i=0;i<14;i++)paper(1500+Math.random()*3000,.09,.21,i*.028)
 break
 case 'shuffle':case 'spread':for(let i=0;i<6;i++)paper(1400+i*280,.19,.15,i*(name==='spread'?.046:.063));break
 case 'turn':paper(1350*rate,.27/rate,.2);paper(3400*rate,.15/rate,.13,.07/rate);break
 case 'metal':tone(2300,.14,.038);tone(3430,.18,.027,.026);break
 case 'lift':paper(4100,.09,.09);break
 case 'draw':case 'slide':paper(name==='draw'?2500:1550,.24,.14);break
 case 'flip':paper(1700,.2,.18);tone(180,.09,.052,.085);break
 case 'stack':paper(1800,.19,.18);tone(185,.1,.05);break
 case 'put':case 'select':tone(name==='put'?153:270,.105,.086);paper(820,.1,.11);break
 case 'wrong':case 'miss':tone(312,.19);if(name==='miss')tone(248,.2,.055,.095);break
 case 'right':case 'pair':tone(990);if(name==='pair')tone(1320,.29,.06,.09);break
 case 'up1':tone(590,.2,.042);break
 case 'up2':tone(784,.21,.042);break
 case 'up3':tone(1180,.29,.044);tone(1770,.34,.031,.055);break
 case 'sorted':case 'matched':case 'all':
 const notes=name==='all'?[523,659,784,1046,1568]:name==='matched'?[784,988,1318]:[880,1175]
 notes.forEach((n,i)=>tone(n,.42,.054,i*.095))
 }
}

const id=new URL(location.href).searchParams.get('id')
let deck
if(id==='demo')deck=await (await fetch('sample.json')).json()
else if(id==='preview')deck=JSON.parse(sessionStorage.preview)
else {const {db,getDoc,doc}=await import('./cloud.js');deck=(await getDoc(doc(db,'decks',id))).data();if(!deck?.published)throw Error()}
const rowsData=deck.rows.map(v=>Array.isArray(v)?v:JSON.parse(v))
if(!rowsData.length||rowsData.length>200||rowsData.some(r=>![5,6].includes(r.length)||!r.every(x=>typeof x==='string'&&x.length<=200)))throw Error()
const studyTitle=deck.title.replace(/^【[中高][１２３]】 /,'')
document.title=studyTitle
document.querySelector('h1').firstChild.textContent=studyTitle+' '
let enBand='#ff96c8',jpBand='#105366'
const colors=deck.palette
if(Array.isArray(colors)&&colors.length&&colors.length<=4&&colors.every(v=>typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v))){
 const h=document.querySelector('h1'),stops=colors.length===4?[0,16,32,76,100]:colors.length===3?[0,22,72,100]:[0,35,100]
 h.style.background=colors.length===1?colors[0]:'linear-gradient(45deg,'+colors.map((v,i)=>v+' '+stops[i]+'% '+stops[i+1]+'%').join(',')+')'
 jpBand=colors[0];enBand=colors[Math.floor(colors.length/2)]
 h.style.textShadow=h.querySelector('i').style.textShadow='0 1px 4px #16343f99'
}
document.documentElement.style.setProperty('--enBand',enBand)
document.documentElement.style.setProperty('--jpBand',jpBand)
document.querySelector('main').hidden=false
const esc=t=>t.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const words=rowsData.map(r=>[r[1],jaDots(r[3])]),alts=i=>rowsData[i][4].split('|').map(x=>x.trim()).filter(Boolean)
const headsAt=rowsData.map((r,i)=>i===0||r[0]!==rowsData[i-1][0]?i:-1).filter(i=>i>=0)
const n=words.length,target=Math.ceil(n*.56),split=headsAt.find(i=>i>=n*.45&&i<=n*.68)||Math.min(n,target)
const key='vocab:'+id+':'+JSON.stringify(rowsData.map(r=>r[1]))+':'
document.querySelector('#loading').hidden=true
const $=s=>document.querySelector(s), paper=$('.paper'),film=$('#film'),main=$('main'),types=rowsData.map(r=>r[2])
let known=[]
try{known=JSON.parse(localStorage[key+'known']||'[]')}catch{}
words.forEach(([en,ja],i)=>{en=esc(en);ja=esc(ja)
let col=paper.children[i<split?1:2]
if(headsAt.includes(i))col.insertAdjacentHTML('beforeend','<h2>Part '+esc(rowsData[i][0])+'</h2>')
col.insertAdjacentHTML('beforeend','<div class="row"><label><input data-id="'+i+'" type="checkbox" class="'+(types[i]==='-'?'d':'')+'" '+(known.includes(i)?'checked':'')+' aria-label="'+en+' 覚えた"></label><b>'+en+'</b><small>'+esc(types[i])+'</small><span>'+ja+'</span></div>')
})
const copy=paper.cloneNode(true);copy.id='copy';copy.inert=true;copy.setAttribute('aria-hidden','true');film.before(copy)
const panel=document.createElement('footer')
panel.innerHTML='<div id="switch" role="group" aria-label="隠す言語"><button aria-label="英語を隠す" title="英語を隠す" aria-pressed="true">EN</button><button aria-label="日本語を隠す" title="日本語を隠す" aria-pressed="false">JP</button></div><button id="mix" aria-label="シャッフル" title="シャッフル"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5h2c6 0 7 14 14 14h2m-3-3 3 3-3 3M3 19h2c2 0 3-1 5-4m4-6c2-3 3-4 5-4h2m-3-3 3 3-3 3"/></svg><span>シャッフル</span></button><button id="original" hidden aria-label="元の順に戻す" title="元の順に戻す">↶</button>'
panel.insertAdjacentHTML('beforeend','<div id="tools"><button id="pen" hidden>赤シート</button><button id="grade" hidden>判定</button><button id="next" hidden>次へ ›</button><div id="reply" role="status" hidden></div></div>')
const narrow=matchMedia('(max-width:720px)')
function positionPanel(){
if(narrow.matches){main.after(panel);panel.style.top=''}
else{const col=paper.lastElementChild;col.append(panel);const row=Array.from(col.querySelectorAll('.row,.judgebar')).at(-1);panel.style.top=(row?row.offsetTop+row.offsetHeight+22:10)+'px'}
}
positionPanel();window.addEventListener('resize',positionPanel)
const states=['未習得','△ 練習中','○ あと少し','◎ 覚えた'],symbols4=['','△','○','◎']
function read(name,fallback){try{return JSON.parse(localStorage.getItem(key+name))??fallback}catch{return fallback}}
function write(name,value){
 try{localStorage.setItem(key+name,JSON.stringify(value,(k,v)=>k==='el'?undefined:v))}
 catch{if(!$('#storageWarning')){const m=document.createElement('div');m.id='storageWarning';m.textContent='この端末に保存できません。空き容量とブラウザ設定をご確認ください。';document.body.prepend(m)}}
}
const near=new Set(read('near',[]))
const learning=new Set(read('learning',[]))
const level=id=>known.includes(id)?3:near.has(id)?2:learning.has(id)?1:0
const checks=[paper,copy].map(root=>Array.from(root.querySelectorAll('input[data-id]')))
const prefs=read('view12',{})
let sheetPosition=prefs.sheet,only=!!prefs.only,notify=()=>{}
function paint(id){
 const v=level(id)
 for(const list of checks){
 const c=list[id];c.checked=v===3;c.indeterminate=v===1||v===2
 c.setAttribute('aria-label',words[id][0]+' '+states[v])
 c.closest('.row').dataset.level=v
 }
}
function inkMark(el,ok){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 svg.setAttribute('viewBox','0 0 100 100')
 svg.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:100;overflow:visible'
 svg.innerHTML='<path d="'+(ok?'M68 86 C7 103 2 42 39 17 C93 -18 114 62 49 92 L40 97':'M21 19 Q57 56 79 81 M81 18 Q45 58 18 80')+'" stroke="#e93430" fill="none" stroke-width="6" stroke-linecap="round" pathLength="1"/>'
 el.append(svg)
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)svg.firstChild.animate([{strokeDasharray:'1',strokeDashoffset:1},{strokeDasharray:'1',strokeDashoffset:0}],{duration:160})
 return svg
}
function setLevel(id,v){
 const prior=level(id)
 v=Math.min(3,Math.max(0,v))
 if(v===1)learning.add(id);else learning.delete(id)
 if(v===2)near.add(id);else near.delete(id)
 if(v===3){if(!known.includes(id))known.push(id)}
 else known=known.filter(i=>i!==id)
 const raised=v>prior
 paint(id);write('known',known);write('near',[...near]);write('learning',[...learning]);notify(id,v)
 if(raised&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
 const row=checks[0][id].closest('.row')
 row.classList.remove('marking');void row.offsetWidth;row.classList.add('marking')
 if(v===3&&!main.hidden){
 const label=row.querySelector('label')
 const circles=inkMark(label,true)
 circles.style.cssText='position:absolute;width:24px;height:24px;inset:0;margin:auto;pointer-events:none'
 const path=circles.firstChild
 path.setAttribute('d','M85 50 A35 35 0 1 1 84 47 M72 50 A22 22 0 1 1 71 47')
 path.setAttribute('stroke','#00583d')
 path.getAnimations().forEach(a=>a.cancel())
 path.animate([{strokeDasharray:'1',strokeDashoffset:1},{strokeDasharray:'1',strokeDashoffset:0}],{delay:260,duration:390,fill:'backwards'}).onfinish=()=>circles.remove()
 checks[0][id].animate([{opacity:0},{opacity:0}],{duration:650})
 }
 }
 if(v>prior)sound(known.length===words.length?'all':'up'+v,.18)
}
words.forEach((_,i)=>paint(i))
paper.onchange=e=>{
 if(!e.target.matches('input[data-id]'))return
 const id=Number(e.target.dataset.id)
 setLevel(id,(level(id)+1)%4)
 if(only&&!writing)filterSheet()
}
function filterSheet(){
 for(const root of [paper,copy]){
 for(const row of root.querySelectorAll('.row'))row.hidden=only&&row.dataset.level==='3'
 for(const h of root.querySelectorAll('h2')){
 let p=h.nextElementSibling
 while(p?.matches('.row[hidden]'))p=p.nextElementSibling
 h.hidden=!p?.matches('.row')
 }
 }
 const empty=only&&known.length===words.length
 film.hidden=empty;copy.hidden=empty
 $('#sheetEmpty').hidden=!empty
 if(!empty&&!main.hidden&&!writing){
 if(!only&&sheetPosition&&sheetPosition.jp===main.classList.contains('jp')){
 const a=sheetPosition;x=a.x*main.clientWidth;y=a.y*main.clientHeight;w=a.w*main.clientWidth;h=a.h*main.clientHeight;draw()
 }else reset()
 }
}
main.insertAdjacentHTML('beforeend','<p id="sheetEmpty" hidden style="text-align:center;padding:20px">全語覚えました！</p>')

let x,y,w,h,start
const limit=(n,a,b)=>Math.max(a,Math.min(n,b))
function draw(){
if(main.hidden||film.hidden)return
let W=main.clientWidth,H=main.clientHeight
w=limit(w,80,W);h=limit(h,34,H);x=limit(x,0,W-w);y=limit(y,0,H-h)
const unit=paper.querySelector('.row:not([hidden])')?.getBoundingClientRect().height||40
film.classList.toggle('shortSheet',h<=unit*2.35)
film.classList.toggle('edgeRight',x+w+46>W)
film.classList.toggle('edgeTop',y+main.getBoundingClientRect().top<46)
Object.assign(film.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'})
copy.style.clipPath='inset('+y+'px '+(W-x-w)+'px '+(H-y-h)+'px '+x+'px)'
}
function reset(keep=false){
 if(main.hidden||!paper.querySelector('.row:not([hidden])'))return
let a=(Array.from(paper.querySelectorAll(main.classList.contains('jp')?'.row:not([hidden]) span':'.row:not([hidden]) b')).find(el=>!keep||keep!==true||el.getBoundingClientRect().left>main.getBoundingClientRect().left+(x>main.clientWidth/2?main.clientWidth/2:0))||paper.querySelector(main.classList.contains('jp')?'.row:not([hidden]) span':'.row:not([hidden]) b')).getBoundingClientRect(),r=main.getBoundingClientRect(),rows=paper.querySelectorAll('.row:not([hidden])')
let previousY=y,previousH=h
x=a.left-r.left-2;y=rows[0].getBoundingClientRect().top-r.top;w=a.width+4;h=rows[Math.min(2,split-1,rows.length-1)].getBoundingClientRect().bottom-r.top-y
if(keep===true){y=previousY;h=previousH}
draw()
}
film.onpointerdown=e=>{
if(e.target.closest('#quickWrite'))return
if(!e.isPrimary||e.button)return
reply.hidden=true;film.setPointerCapture(e.pointerId)
start={x,y,w,h,u:e.pageX,v:e.pageY,size:e.target.id==='corner'}
}
film.onpointermove=e=>{
if(!start||!e.isPrimary)return
let dx=e.pageX-start.u,dy=e.pageY-start.v
if(start.size){w=Math.min(main.clientWidth-x,start.w+dx);h=Math.min(main.clientHeight-y,start.h+dy)}
else{x=start.x+dx;y=start.y+dy}
draw()
}
film.onlostpointercapture=film.onpointercancel=film.onpointerup=()=>start=null
const modes=document.querySelectorAll('#switch button')

const layouts=[paper,copy].map(root=>({
  cols:Array.from(root.querySelectorAll('section')),
  rows:Array.from(root.querySelectorAll('.row')),
  heads:Array.from(root.querySelectorAll('h2'))
}))
function arrange(mixed,existing){
  setErase(false)
  const resume=writing;if(resume)finishWriting()
  const order=existing||words.map((_,i)=>i)
  if(mixed&&!existing)for(let i=order.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[order[i],order[j]]=[order[j],order[i]]
  }
  main.classList.toggle('mixed',mixed)
  for(const {cols,rows,heads} of layouts){
    cols.forEach(col=>col.replaceChildren())
    order.forEach((id,k)=>{
      const col=cols[k<split?0:1]
      if(!mixed&&headsAt.includes(k))col.append(heads[headsAt.indexOf(k)])
      col.append(rows[id])
    })
  }
  $('#original').hidden=!mixed
  positionPanel()
  reset();if(resume&&ordered().length)beginWriting(ordered().slice(0,batch))
}
$('#original').innerHTML='<svg viewBox="0 0 26 26" aria-hidden="true" fill="currentColor"><text x="1" y="8" font-size="9">1</text><text x="1" y="16" font-size="9">2</text><text x="1" y="25" font-size="9">3</text><path stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M10 5h13M10 13h13M10 21h13"/></svg>' 
let writing=false,session=0,entries=[],batch=0,following=0,bars=[]
const pen=$('#pen'),grade=$('#grade'),next=$('#next'),reply=$('#reply')
const ordered=()=>Array.from(paper.querySelectorAll('.row:not([hidden])'))
function cancel(){
 stopVoice()
 session++;busy(false)
}
function busy(value){
 next.disabled=value
 for(const bar of bars){
 bar.firstChild.disabled=value
 bar.firstChild.textContent=value?'判定中':'✓ 判定'
 }
}
function removeEntries(){
 cancel()
 for(const bar of bars)bar.remove()
 bars=[]
 $('#tools').append(grade)
 for(const {row,box,id} of entries){row.querySelector('.solution')?.remove();box.remove();row.classList.remove('active');markWord(id)}
 entries=[]
}
function finishWriting(){
 removeEntries();writing=false;main.classList.remove('writing')
 grade.hidden=next.hidden=reply.hidden=true;pen.hidden=true
 positionPanel();if(only)filterSheet();draw()
}
function covered(){
 const sheet=film.getBoundingClientRect()
 const range=document.createRange()
 return ordered().filter(row=>{
  range.selectNodeContents(row.querySelector('b'))
  return Array.from(range.getClientRects()).some(r=>
    Math.min(r.right,sheet.right)-Math.max(r.left,sheet.left)>0.5 &&
    Math.min(r.bottom,sheet.bottom)-Math.max(r.top,sheet.top)>0.5)
 })
}
function fromSheet(){
 const selected=covered()
 if(!selected.length){
 reply.hidden=false;reply.textContent='シートを英単語に重ねてください'
 return
 }
 batch=selected.length
 beginWriting(selected)
}
function beginWriting(selected){
 removeEntries();writing=true;main.classList.add('writing')
 pen.hidden=false
 grade.hidden=next.hidden=reply.hidden=false
 reply.textContent=selected.length+'語　赤い欄に英語を書いて判定'
 const rows=ordered()
 following=rows.indexOf(selected.at(-1))+1
 for(const row of selected){
 const check=row.querySelector('input[data-id]'),id=Number(check.dataset.id)
 const box=document.createElement('div')
 box.className='answer'
 box.innerHTML='<input type="text" lang="en" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"><i></i>'
 const f=box.firstChild
 f.setAttribute('aria-label',words[id][1]+' の英語')
 f.onblur=()=>{f.value=f.value.toLowerCase()}
 f.oninput=()=>{cancel();row.querySelector('.solution')?.remove();positionPanel();for(const bar of bars)bar.lastChild.textContent=entries.length+'語';box.lastChild.textContent='';box.classList.remove('correct');reply.textContent='文字に変わったら判定'}
 row.classList.add('active');row.querySelector('b').append(box)
 entries.push({row,check,id,box,f})
 }
 const columns=new Set(selected.map(row=>row.parentElement))
 for(const col of columns){
 const last=selected.filter(row=>row.parentElement===col).at(-1)
 const bar=document.createElement('div')
 bar.className='judgebar'
 const btn=bars.length?grade.cloneNode(false):grade
 btn.removeAttribute('hidden')
 if(bars.length){btn.removeAttribute('id');btn.onclick=()=>grade.click()}
 const count=document.createElement('span')
 count.textContent=selected.length+'語'+(columns.size>1?'まとめて':'')
 const back=document.createElement('button')
 back.type='button';back.className='backSheet';back.append($('#quickWrite svg').cloneNode(true),'終了')
 back.onclick=finishWriting
 bar.append(btn,back,count);last.after(bar);bars.push(bar)
 }
 busy(false);positionPanel()
 next.hidden=selected.length===rows.length
 next.textContent=following>=rows.length?'先頭へ':'次へ ›'
 const rect=entries[0].row.getBoundingClientRect()
 if(rect.top<0||rect.bottom>innerHeight-(narrow.matches?150:0))entries[0].row.scrollIntoView({block:'center'})
}
$('#quickWrite').onclick=fromSheet
pen.onclick=finishWriting
next.onclick=()=>{
 const index=following%ordered().length
 beginWriting(ordered().slice(index,index+batch))
 const row=entries[0].row,a=row.querySelector('b').getBoundingClientRect(),r=main.getBoundingClientRect()
 x=a.left-r.left-2;y=row.getBoundingClientRect().top-r.top
}
function clean(value){
 return value.normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'").replace(/[‐‑–−]/g,'-').replace(/\.{2,}/g,'').replace(/[()]/g,'').trim().replace(/\s+/g,' ')
}
function matches(id,v){
 const a=clean(v)
 return a===clean(words[id][0])||alts(id).some(t=>clean(t)===a)
}
function compareSpelling(a,b){
 const n=a.length,m=b.length
 const d=Array.from({length:n+1},(_,i)=>Array.from({length:m+1},(_,j)=>i+j))
 const swap=(i,j)=>i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1]
 for(let i=1;i<=n;i++)for(let j=1;j<=m;j++){
 d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+Number(a[i-1]!==b[j-1]),swap(i,j)?d[i-2][j-2]+1:Infinity)
 }
 let i=n,j=m
 const diff=new Set(),extra=[],gaps=[]
 while(i||j){
 if(i&&j&&a[i-1]===b[j-1]){i--;j--}
 else if(swap(i,j)&&d[i][j]===1+d[i-2][j-2]){diff.add(--j);diff.add(--j);i-=2}
 else if(i&&j&&d[i][j]===1+d[i-1][j-1]){diff.add(--j);i--}
 else if(j&&d[i][j]===1+d[i][j-1])diff.add(--j)
 else{extra.unshift(i);gaps.push(j);i--}
 }
 return {cost:d[n][m],diff,extra,gaps}
}
let marks={}
try{marks=JSON.parse(localStorage.getItem(key+'marks')||'{}')||{}}catch{}
function saveMarks(){
 try{localStorage.setItem(key+'marks',JSON.stringify(marks))}catch{}
}
const erase=document.createElement('button')
erase.id='erase'
erase.title='消しゴム'
erase.setAttribute('aria-label','消しゴム')
erase.innerHTML='<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M3 14 14 3Q15 2 16 3L22 9 11 20H8L3 15Z M8 9 16 17 M10 20H22"/></svg><span>完了</span>'
panel.append(erase)
let stroke=null
function setErase(on){
 stroke=null
 main.classList.toggle('erasing',on)
 erase.setAttribute('aria-pressed',String(on))
}
setErase(false)
erase.onclick=()=>setErase(!main.classList.contains('erasing'))
document.addEventListener('keydown',e=>{if(e.key==='Escape')setErase(false)})
function wipe(x,y){
 const b=document.elementFromPoint(x,y)?.closest('.row b')
 if(!b||!paper.contains(b))return
 const id=b.parentElement.querySelector('input').dataset.id
 if(!marks[id])return
 delete marks[id]
 saveMarks()
 markWord(id)
}
paper.addEventListener('pointerdown',e=>{
 if(!main.classList.contains('erasing')||!e.isPrimary||e.button||!e.target.closest('.row b'))return
 paper.setPointerCapture(e.pointerId)
 stroke=e
 wipe(e.clientX,e.clientY)
})
paper.addEventListener('pointermove',e=>{
 if(stroke?.pointerId!==e.pointerId)return
 const dx=e.clientX-stroke.clientX,dy=e.clientY-stroke.clientY
 const steps=Math.ceil(Math.hypot(dx,dy)/10)
 for(let i=1;i<=steps;i++)wipe(stroke.clientX+dx*i/steps,stroke.clientY+dy*i/steps)
 stroke=e
})
for(const name of ['pointerup','pointercancel','lostpointercapture'])paper.addEventListener(name,e=>{
 if(stroke?.pointerId===e.pointerId)stroke=null
})
function markWord(id){
 const raw=words[id][0],m=marks[id]
 const indices=Array.from(raw.matchAll(/[^().]/g),v=>v.index).slice(0,clean(raw).length)
 for(const layout of layouts){
 const b=layout.rows[id].querySelector('b')
 b.textContent=''
 let normal=''
 for(let i=0;i<raw.length;i++){
 const k=indices.indexOf(i),css=[]
 if(m&&k>=0){
 if(m.diff.includes(k))css.push('miss')
 if(m.gaps.includes(k))css.push('gap')
 if(k===indices.length-1&&m.gaps.includes(k+1))css.push('endgap')
 }
 if(!css.length){normal+=raw[i];continue}
 if(normal){b.append(normal);normal=''}
 const u=document.createElement('u')
 u.className=css.join(' ');u.textContent=raw[i];b.append(u)
 }
 if(normal)b.append(normal)
 const ink=document.createElement('em')
 ink.append(...b.childNodes);b.append(ink)
 }
}
function rememberMistake(id,value,ok){
 delete marks[id]
 const a=clean(value).slice(0,120)
 if(!ok&&a){
 const raw=clean(words[id][0])
 const options=[raw]
 options.push(...alts(id).map(clean))
 const {text,diff,extra,gaps}=options.map(text=>({text,...compareSpelling(a,text)})).sort((x,y)=>x.cost-y.cost)[0]
 const changes=diff.size+extra.length
 const same=[...text].filter((c,i)=>/[a-z]/.test(c)&&!diff.has(i)).length
 if(changes>0&&changes<=3&&same>=2&&same>=Math.ceil(text.replace(/[^a-z]/g,'').length*.45)){
 const map=k=>text==='i am afraid'?(k===2?1:k>2?k-1:k):k
 marks[id]={diff:[...diff].map(map),gaps:gaps.map(map)}
 }
 }
 saveMarks()
}
words.forEach((_,id)=>markWord(id))
function reveal(row,id,value){
 const result=document.createElement('strong')
 result.className='solution'
 result.setAttribute('role','status')
 const a=clean(value).slice(0,120)
 const variants=[words[id][0]]
 variants.push(...alts(id))
 if(!a)result.textContent=variants[0]
 else{
 const {text,diff,extra}=variants.map(text=>({text,...compareSpelling(a,clean(text))})).sort((u,v)=>u.cost-v.cost)[0]
 let k=0
 for(const c of text){
 if(!/[().]/.test(c)&&diff.has(k++)){
 const mark=document.createElement('mark')
 mark.textContent=c===' '?'␣':c
 result.append(mark)
 }else result.append(c)
 }
 if(extra.length){
 const hint=document.createElement('em')
 hint.textContent=extra.slice(0,3).map(i=>i+'文字目の「'+(a[i-1]===' '?'空白':a[i-1])+'」').join('、')+(extra.length>3?'など':'')+'が余分'
 result.append(hint)
 }
 }
 row.querySelector('span').append(result)
 positionPanel()
}
grade.onclick=async()=>{
 pronounce(...entries.map(entry=>entry.id))
 const run=++session;let right=0
 busy(true);reply.textContent=''
 for(const {row,box,f} of entries){row.querySelector('.solution')?.remove();f.value=f.value.toLowerCase();box.classList.remove('correct');box.lastChild.textContent=''}
 let step=0
 positionPanel()
 for(const {row,box,f,check,id} of entries){
 await new Promise(done=>setTimeout(done,step++?350:100))
 if(run!==session)return
 const ok=matches(id,f.value)
 rememberMistake(id,f.value,ok)
 box.lastChild.textContent=ok?'✓':f.value.trim()?'×':'–'
 const answer=f.value.trim()
 if(answer)sound(ok?'right':'wrong')
 if(answer&&f.dataset.graded!==answer){
 setLevel(id,level(id)+(ok?1:-1))
 f.dataset.graded=answer
 }
 if(ok){box.classList.add('correct');right++}
 else reveal(row,id,f.value)
 }
 for(const bar of bars)bar.lastChild.textContent=right+' / '+entries.length+' 正解'
 reply.textContent=right+' / '+entries.length+' 正解'+(right===entries.length?'！':'　× は書き直せます')
 busy(false) // The queued pronunciations outlast the grading animation.
}
reset();window.addEventListener('resize',draw)

;(()=>{
const symbols=[
 '<rect x="6" y="3" width="19" height="24" rx="2"/><path d="M10 8h11M10 22h8"/><rect x="3" y="11" width="18" height="8" rx="1.5" fill="#fa5268" stroke="#fa5268"/>',
 '<rect x="5" y="8" width="22" height="16" rx="2"/><path d="M8 5h16M14 14h8m-8 4h5M8 13c-8-4-8 9 0 6"/><circle cx="9" cy="16" r="1"/>',
 '<rect x="2" y="9" width="7" height="13" rx="1" transform="rotate(-18 5 16)"/><rect x="11.5" y="5" width="7" height="13" rx="1"/><rect x="21" y="9" width="7" height="13" rx="1" transform="rotate(18 24 16)"/>'

]
const links=['赤シート','リング','机に並べる'].map((name,i)=>'<button aria-label="'+name+'" title="'+name+'"><svg width="29" height="29" viewBox="0 0 30 30" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+symbols[i]+'</svg></button>').join('')
const topbar=document.createElement('nav')
topbar.className='modeNav'
topbar.setAttribute('aria-label','学習モード')
topbar.innerHTML=links
topbar.firstChild.setAttribute('aria-pressed','true')
const sheetDock=document.createElement('div')
sheetDock.className='modeDock'
panel.append(sheetDock)
sheetDock.append(topbar,panel.querySelector('#tools'))
const dlg=document.createElement('div');dlg.hidden=true;dlg.setAttribute('role','region')
dlg.id='desk';dlg.setAttribute('aria-label','Lesson 9 単語カード')
dlg.innerHTML=`<nav><div id="prefs"><div id="frontSide" role="group" aria-label="表の言語"><span>表</span><button id="jSide">日本語</button><button id="eSide">英語</button></div><button id="filterBtn">未暗記のみ</button><div id="orderChoice" role="group" aria-label="並び順"><button id="orderBtn">順番どおり</button><button id="randomBtn">シャッフル</button></div></div><span id="counter"></span></nav><div id="board"></div><div id="help"></div><div class="modeDock"><div id="tabs" class="modeNav" role="navigation" aria-label="学習モード">${links}</div><div id="actions"></div></div>`
Array.from(dlg.querySelector('#tabs').children).forEach((el,i)=>el.id=['closeCards','ringTab','tableTab'][i])
document.body.append(dlg)
const board=$('#board'),actions=$('#actions'),hint=$('#help')
let table=false,ja=true,deck=[],idx=0,reverse=false,z=2,laid=[],pool=[],last=null,W,H,cw,ch,drag=null
const pressed=(b,v)=>{b.classList.toggle('active',v);b.setAttribute('aria-pressed',v)}
const sync=()=>{
 $('#counter').textContent='✓ '+known.length+' / '+words.length
 dlg.querySelectorAll('[data-check]').forEach(b=>{
 const v=level(+b.dataset.check)
 b.dataset.level=v;b.textContent=symbols4[v];b.setAttribute('aria-label',states[v])
 })
}
function toggleCard(id){
 setLevel(id,(level(id)+1)%4)
 if(only&&known.includes(id))activate()
}
function control(name,fn,primary=false){
 let b=document.createElement('button');b.textContent=name;b.onclick=fn
 if(primary)b.className='primary'
 actions.append(b);return b
}
const breaks={
 newscaster:'news-cast-er',participate:'par-tic-i-pate',popularity:'pop-u-lar-i-ty',International:'In-ter-na-tion-al',Olympic:'O-lym-pic',Committee:'Com-mit-tee',scholarship:'schol-ar-ship',commentator:'com-men-ta-tor',response:'re-sponse',concentration:'con-cen-tra-tion',athlete:'ath-lete',acknowledge:'ac-knowl-edge',regardless:'re-gard-less',teamwork:'team-work',rocket:'rock-et',powered:'pow-ered',compete:'com-pete',screen:'screen',obtain:'ob-tain',afraid:'a-fraid',venue:'ven-ue',widely:'wide-ly',sharply:'sharp-ly'
}
function syllables(s){if(s==='International Olympic Committee')return 'International<br>Olympic Committee';return s.replace(/[a-zA-Z]+/g,w=>(Object.hasOwn(breaks,w)?breaks[w]:w).replaceAll('-','&shy;'))}
let ringJP=prefs.ringJP??true
const japaneseFront=()=>!table?ringJP:activity===1?false:activity===2?ja:!ja
function speakFace(o){
 if(o.back===japaneseFront())pronounce(o.id)
 else stopVoice()
}
function card(id,ring=false){
 const el=document.createElement('div')
 el.className='tile'+(ring?' ringTile':'')
 el.tabIndex=0
 const face=(back)=>{
 const jp=back!==japaneseFront(), word=words[id][Number(jp)]
 let fs=jp?(word.length>6?8.2:12):(word.length>19?7.2:word.length>12?9:12)
 return '<div class="face3 '+(back?'reverse':'')+'"><strong lang="'+(jp?'ja':'en')+'" style="--fs:'+fs+'cqw">'+(jp?esc(word):syllables(esc(word)))+'</strong>' +(ring?'<i class="hole"></i>':'' )+'</div>'
 }
 el.innerHTML=(ring?'<div class="bundle"></div>':'')+'<div class="sheet3">'+face(false)+face(true)+'</div>'
 el.querySelectorAll('.tick').forEach(b=>b.onclick=()=>toggleCard(id))
 board.append(el);return el
}
let pinching=false
function cancelSingle(){
 if(drag)drag.cancelled=true
}
dlg.addEventListener('touchstart',ev=>{
 if(ev.touches.length>1){pinching=true;cancelSingle()}
},{capture:true,passive:true})
for(const name of ['touchend','touchcancel'])dlg.addEventListener(name,ev=>{
 if(!ev.touches.length)pinching=false
},{capture:true,passive:true})
dlg.addEventListener('pointerdown',ev=>{if(!ev.isPrimary)cancelSingle()},true)
function gesture(el,start,move,end){
 el.onpointerdown=e=>{
 if(pinching||drag||!e.isPrimary||e.button||e.target.closest('button'))return
 el.setPointerCapture(e.pointerId)
 drag={x:e.clientX,y:e.clientY,id:e.pointerId,el,d:0}
 start(drag)
 }
 el.onpointermove=e=>{
 if(!drag||drag.el!==el||e.pointerId!==drag.id)return
 if(drag.cancelled||pinching)return
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y
 drag.d=Math.max(drag.d,Math.hypot(dx,dy))
 if(drag.d>5)move(drag,dx,dy)
 }
 el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{
 if(!drag||drag.el!==el||drag.id!==e.pointerId)return
 const old=drag;drag=null;end(old,old.cancelled||pinching||e.type!=='pointerup')
 }
}
let shuffled=false,grid=false,zoom=1,panX=0,panY=0
let removed=[],notice=''
let mixMotion=[]
$('#original').onclick=()=>mixSheet(false)
function mixSheet(mixed=true){
 main.classList.add("mixing");setTimeout(()=>{main.classList.remove("mixing");window.dispatchEvent(new Event("notesReflow"))},510)
 mixMotion.forEach(a=>a.cancel())
 mixMotion=[]
 sound('mixPaper')
 if(reduced())return arrange(mixed)
 const rows=layouts.flatMap(l=>l.rows)
 const before=rows.map(r=>r.getBoundingClientRect())
 arrange(mixed)
 const after=rows.map(r=>r.getBoundingClientRect())
 rows.forEach((row,i)=>{
 const a=before[i],b=after[i]
 if(!b.height||Math.min(a.top,b.top)>innerHeight+80||Math.max(a.bottom,b.bottom)<-80)return
 const x=a.left-b.left,y=a.top-b.top
 mixMotion.push(row.animate([
 {transform:'translate('+x+'px,'+y+'px)',opacity:1},
 {transform:'translate('+(x*.55+(i%layouts[0].rows.length%2?16:-16))+'px,'+y*.55+'px) scale(.94)',opacity:.18,offset:.43},
 {transform:'translate(0,0)',opacity:1}
 ],{duration:490,easing:'cubic-bezier(.42,0,.22,1)'}))
 })
}
$('#mix').onclick=()=>{
 if(dlg.hidden)return mixSheet()
 sound('shuffle')
 if(!table&&!drag){ringOrder=randomize(deck.slice());idx=0;render()}
}
let ringOrder
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
function shiftDesk(update,dir){
 if(reduced()||drag){update();return}
 dlg.querySelectorAll('.oldDesk').forEach(e=>e.remove())
 const old=board.cloneNode(true)
 old.removeAttribute('id')
 old.classList.add('oldDesk')
 old.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'))
 old.querySelectorAll('canvas').forEach((e,i)=>e.getContext('2d').drawImage(board.querySelectorAll('canvas')[i],0,0))
 const style=getComputedStyle(board)
 Object.assign(old.style,{position:'absolute',overflow:'hidden',top:board.offsetTop+'px',left:'0',width:'100%',height:board.offsetHeight+'px',background:style.background,perspective:style.perspective,pointerEvents:'none',zIndex:20})
 old.inert=true
 update()
 dlg.append(old)
 const timing={duration:570,easing:'cubic-bezier(.4,0,.17,1)'}
 const travel=dir*board.offsetHeight
 const out=[{}, {transform:'translateY('+(-travel)+'px)'}]
 const into=[{transform:'translateY('+travel+'px)'},{transform:'none'}]
 const anim=old.animate(out,timing)
 anim.onfinish=anim.oncancel=()=>old.remove()
 board.animate(into,timing)
}
function shuffleTable(){
 const rect=board.getBoundingClientRect()
 const origins=new Map(laid.map(o=>[o.id,o.el.getBoundingClientRect()]))
 const pile=board.querySelector('.pile')?.getBoundingClientRect()
 shuffled=true;layoutAll();sound('shuffle')
 if(reduced())return
 for(const [i,o] of laid.entries()){
 const el=o.el,b=el.getBoundingClientRect(),a=origins.get(o.id)||pile||b
 const x=b.left+b.width/2,y=b.top+b.height/2
 const tr=(dx,dy,s,r)=>'translate('+dx+'px,'+dy+'px) scale('+s+') rotate('+r+'deg)'
 const mid=(dx,dy,angle)=>tr(rect.left+W/2-x+dx,rect.top+H/2-y+dy,Math.min(.34*W,224)/cw,angle)
 const side=i%2?1:-1
 el.animate([{transform:tr(a.left+a.width/2-x,a.top+a.height/2-y,a.width/cw,0)},
 {offset:.32,transform:mid(0,-i*.035,tilt()*.25)},
 {offset:.49,transform:mid(side*Math.min(104,W*.19),side*12,side*9)},
 {offset:.67,transform:mid(0,0,tilt()*.32)},
 {transform:el.style.transform}],{duration:1090,delay:Math.random()*125,fill:'backwards',easing:'ease-in-out'})
 }
}

function putBack(v,origin){
 if(!removed.includes(v))return
 removed.splice(removed.indexOf(v),1)
 if(only&&level(v.id)===3){persist();only=false;loadSession();removed=removed.filter(x=>x.id!==v.id);toolbar()}
 if(only)reconcile()
 const available=ringOrder?[...ringOrder.filter(id=>deck.includes(id)),...deck.filter(id=>!ringOrder.includes(id))]:deck
 idx=Math.max(0,available.filter(id=>!removed.some(x=>x.id===id)).indexOf(v.id))
 render()
 const page=board.querySelector('[data-return-page]')
 if(!origin||!page||reduced()){sound('metal');return}
 const dest=page.getBoundingClientRect()
 const dx=origin.left+origin.width/2-dest.left-dest.width/2
 const dy=origin.top+origin.height/2-dest.top-dest.height/2
 const flight=page.animate([
 {transform:'translate('+dx+'px,'+dy+'px) scale('+origin.width/dest.width+') rotate('+(dx<0?-6:6)+'deg)'},
 {offset:.73,transform:'translate(18px,-15px) scale(1.025) rotate(1.8deg)',boxShadow:'0 14px 23px #452b1740'},
 {transform:'none'}],{duration:550,easing:'cubic-bezier(.34,.05,.24,1)'})
 flight.onfinish=()=>{if(page.isConnected&&!table&&!dlg.hidden)sound('metal')}
}
function foldCorners(){
 board.querySelectorAll('.scraps.open').forEach(pile=>pile.fold())
}
document.addEventListener('pointerdown',ev=>{
 if(!ev.target.closest('.scraps'))foldCorners()
},true)
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&board.querySelector('.scraps.open')){foldCorners();ev.stopImmediatePropagation()}})
function corners(){
 for(let k=0;k<4;k++){
 const items=removed.filter((v,i)=>(v.corner??i%4)===k)
 if(!items.length)continue
 const pile=document.createElement('div')
 pile.className='scraps'
 pile.style[k%2?'right':'left']='2%'
 pile.style[k>1?'bottom':'top']='2%'
 const recent=items.slice(-3).reverse()
 const label=['左上','右上','左下','右下'][k]+'の束 '+items.length+'枚'
 const setOpen=open=>{
 pile.classList.toggle('open',open)
 for(const [i,e] of [...pile.children].entries()){
 e.tabIndex=open||!i?0:-1
 e.setAttribute('aria-label',open?e.textContent+'をリングに戻す':label)
 e.setAttribute('aria-hidden',String(!open&&i>0))
 }
 }
 pile.fold=()=>setOpen(false)
 function select(v,e){
 if(pile.classList.contains('open'))putBack(v,e.getBoundingClientRect())
 else{foldCorners();setOpen(true)}
 }
 for(const [i,v] of recent.entries()){
 const e=document.createElement('span')
 e.setAttribute('role','button')
 e.textContent=words[v.id][v.face??0]
 e.lang=v.face?'ja':'en';e.classList.toggle('rightHole',k%2===0);e.classList.toggle('long',e.textContent.length>15)
 e.style.setProperty('--fan',((k%2?-1:1)*108*i)+'%')
 e.style.transform='rotate('+((v.id*7)%13-6)+'deg)'
 e.style.zIndex=3-i
 e.onkeydown=ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();select(v,e)}}
 e.onclick=ev=>{if(ev.detail===0&&ev.pointerType!=='touch')select(v,e)}
 gesture(e,d=>{d.open=pile.classList.contains('open')},(d,x,y)=>{
 if(!d.open)return
 d.dx=x;d.dy=y;e.classList.add('moving')
 e.style.transform='translate('+x+'px,'+y+'px) rotate(3deg)'
 },(d,cancel)=>{
 const origin=e.getBoundingClientRect()
 e.classList.remove('moving');e.style.transform='rotate('+((v.id*7)%13-6)+'deg)'
 if(cancel)return
 if(d.d<6){select(v,e);return}
 if(!d.open)return
 const r=board.getBoundingClientRect(),x=d.x-r.left+(d.dx||0),y=d.y-r.top+(d.dy||0)
 const width=Math.min(W*.455,H*1.16,600)
 if(Math.abs(x-W/2)<=width+10&&Math.abs(y-H*.48)<=width*.30+12)putBack(v,origin)
 })
 pile.append(e)
 }
 setOpen(false);board.append(pile)
 }
}

function ringView(){
 const orderedDeck=ringOrder?[...ringOrder.filter(id=>deck.includes(id)),...deck.filter(id=>!ringOrder.includes(id))]:deck
 const cards=orderedDeck.filter(id=>!removed.some(o=>o.id===id))
 const undo=()=>{
 const item=removed.pop()
 if(!item)return
 sound('metal');setLevel(item.id,item.beforeLevel??0)
 idx=item.before;notice='';render()
 }
 corners()
 idx=limit(idx,0,cards.length)
 const width=Math.min(W*.455,H*1.16,600),height=width*.6
 const tag=document.createElement('div');tag.id='countTag';tag.textContent=idx+' / '+cards.length+' 枚';if(cards.length)board.append(tag)
 const radius=width*.06+4
 function metalLayer(level){
 const cv=document.createElement('canvas')
 cv.width=480;cv.height=320
 cv.style.cssText='position:absolute;pointer-events:none;left:50%;top:48%;transform:translate(-50%,-50%);width:'+radius*3+'px;height:'+radius*2+'px;z-index:'+level
 board.append(cv)
 const ctx=cv.getContext('2d')
 ctx.translate(240,160);ctx.scale(160,160)
 return ctx
 }
 const lower=metalLayer(0),wire=metalLayer(3),front=metalLayer(7)
 function arc(ctx,start,end,shade){
 if(end<=start)return
 ctx.save()
 ctx.lineCap='round'
 function line(offset,color,size){
 ctx.beginPath()
 ctx.ellipse(0,0,1+offset,.51+offset,0,start,end)
 ctx.strokeStyle=color;ctx.lineWidth=size;ctx.stroke()
 }
 if(shade){
 ctx.save();ctx.translate(.014,.075);ctx.shadowColor='#321b0c88';ctx.shadowBlur=16
 line(0,'#38211252',.15);ctx.restore()
 }
 const finish=ctx.createLinearGradient(-1,0,1,0)
 ;['#393934','#989086','#ebeff1','#8f9aa0','#dce2e8','#fbfcff','#858d94','#eceef1','#514e47'].forEach((c,i)=>finish.addColorStop(i/8,c))
 line(0,'#3d4143',.154);line(-.008,finish,.127)
 line(-.047,'#25252577',.037);line(.027,'#ffffffc9',.025);line(.052,'#fff9',.009)
 ctx.restore()
 }
 const pi=Math.PI
 if(!idx)arc(lower,pi*.5-.16,pi,true)
 if(idx===cards.length)arc(lower,0,pi*.5+.16,true)
 arc(wire,pi,2*pi,true)
 function thread(p){
 front.clearRect(-1.5,-1,3,2)
 if(p<.5)arc(front,pi,pi*(2-p),false)
 else arc(front,pi*(2-p),2*pi,false)
 }
 if(!cards.length){
 hint.textContent=''
 const n=note('Well done!');n.style.top='72%'
 control('取り消す',undo)
 control('すべてリングに戻す',()=>{
 if(!reduced())board.querySelectorAll('.scraps').forEach((el,i)=>{
 const ghost=el.cloneNode(true);ghost.style.pointerEvents='none'
 const rect=el.getBoundingClientRect(),dest=board.getBoundingClientRect()
 dlg.append(ghost)
 Object.assign(ghost.style,{position:'fixed',left:rect.left+'px',top:rect.top+'px',right:'auto',bottom:'auto',width:rect.width+'px',height:rect.height+'px',zIndex:999})
 const anim=ghost.animate([{}, {translate:(dest.left+W*.65-rect.left-rect.width/2)+'px '+(dest.top+H*.48-rect.top-rect.height/2)+'px',opacity:.2}],{duration:430,delay:i*45,fill:'both',easing:'ease-in'})
 anim.onfinish=()=>ghost.remove()
 })
 sound('metal');removed=[];idx=0;notice=''
 if(only){persist();only=false;loadSession();removed=[];idx=0;toolbar()}
 render()
 const page=board.querySelector('[data-return-page]')
 if(page&&!reduced())page.animate([{opacity:0},{opacity:1}],{delay:350,duration:240,fill:'backwards'})
 },true)
 return
 }
 let locked=false
 function leaf(n,left){
 if(n<0||n>=cards.length)return
 const el=card(cards[n],true)

 const page=el.querySelector('.sheet3')
 const base=el.querySelector('.bundle')
 const depth=Math.min(15,(left?n:cards.length-n-1)*.6)
 base.style.transform='translateY('+depth+'px)'
 Object.assign(el.style,{width:width+'px',height:height+'px',left:'50%',top:'48%',transform:'translateY(-50%)',pointerEvents:'none',perspective:'none',transformStyle:'preserve-3d'})
 Object.assign(base.style,{left:left?'auto':'4px',right:left?'calc(100% + 4px)':'auto',width:'100%'})
 Object.assign(page.style,{transformOrigin:'-4px 50%',left:'4px',width:'100%',pointerEvents:'auto',transition:'none',transform:'rotateY('+(left?-180:0)+'deg)'})
 page.querySelectorAll('.face3').forEach((f,i)=>f.setAttribute('aria-hidden',String(i!==+left)))
 return {el,page,base,n,left}
 }
 board.style.perspective='2200px'
 const l=leaf(idx-1,true),r=leaf(idx,false)
 if(r)r.el.dataset.returnPage=""
 function startTurn(v){
 if(locked||!v)return
 locked=true
 const {el,page,base,n,left}=v
 el.style.zIndex=5;base.hidden=true
 const under=leaf(n+(left?-1:1),left)
 if(under)under.el.style.zIndex=1
 let p=+left
 function update(value){
 p=limit(value,0,1)
 const rise=Math.sin(pi*p)
 page.style.transform='translateY('+(-radius*.51*rise)+'px) rotateY('+(-180*p)+'deg)'
 thread(p)
 page.style.boxShadow='0 '+(rise*12)+'px '+(rise*25)+'px rgba(50,30,12,'+(.22*rise)+')'
 const shade=1-.18*Math.sin(p*Math.PI)
 for(const f of page.children)f.style.filter='brightness('+shade+')'
 }
 function finish(toLeft,rate=1){
 if(toLeft!==left){
 sound('turn',0,rate)
 if(toLeft===japaneseFront())pronounce(cards[n])
 else stopVoice()
 }
 const ms=Math.max(100,Math.round(400/rate*Math.abs(p-Number(toLeft))))
 const from=p,t0=performance.now()
 function frame(now){
 if(!el.isConnected||dlg.hidden)return
 const t=limit((now-t0)/ms,0,1)
 update(from+(Number(toLeft)-from)*(t*t*(3-2*t)))
 if(t<1)return requestAnimationFrame(frame)
 if(toLeft!==left)idx+=left?-1:1
 render()
 }
 requestAnimationFrame(frame)
 }
 const sign=left?-1:1
 const threshold=Math.min(102,width*.235)
 const side=page.children[+left]
 let slope=0
 function pull(dist,dy){
 slope=limit(dy/threshold,-1,1)
 const k=Math.min(1,dist/threshold)
 const stretch=width*.06*k
 page.style.transform='translate('+sign*stretch+'px,'+slope*k*width*.012+'px) rotateZ('+sign*k*(slope*10+1.15)+'deg) rotateY('+(-180*Number(left))+'deg)'
 page.style.boxShadow='0 9px 22px #28190244'
 side.classList.add('stretch')
 side.style.setProperty('--rip',Math.min(100,k*100+3)+'%')
 el.style.zIndex=2
 tag.textContent=k>=1?'離して切り離す':'外側へ引くと外れます'
 }
 function detach(){
 sound('tear')
 const id=cards[n],beforeLevel=level(id)
 setLevel(id,beforeLevel+1)
 const bottom=Math.abs(slope)<.1?Math.random()<.5:slope>0
 const corner=(bottom?2:0)+(left?0:1)
 removed.push({id,beforeLevel,before:idx,corner,face:Number(left!==japaneseFront())})
 if(left)idx--
 persist();notice='カードを外しました'
 tag.textContent=notice
 sync()
 side.classList.add('torn')
 const size=Math.min(W*.155,innerHeight*.23,145)
 const dx=sign*(W*.48-size*.5-width*.5)
 const dy=bottom?H*.50-size*.3:-H*.46+size*.3
 page.style.transition='transform .39s ease-in-out'
 page.style.transform='translate('+dx+'px,'+dy+'px) rotateZ('+((id*7)%17-8)+'deg) scale('+size/width+') rotateY('+(-180*Number(left))+'deg)'
 setTimeout(()=>{if(el.isConnected&&!dlg.hidden)render()},395)
 }
 return {pull,detach,threshold,update,finish,release(cancel,tap,rate){finish(cancel?left:tap?!left:p>.5,rate)}}
 }
 for(const v of [l,r])if(v){
 gesture(v.page,d=>{d.turn=startTurn(v);d.started=performance.now()},(d,dx,dy)=>{
 if(!d.turn)return
 const outward=dx*(v.left?-1:1)
 if(!d.mode&&outward>6&&outward>Math.abs(dy)*.18)d.mode='pull'
 if(!d.mode&&outward< -6&&-outward>Math.abs(dy)*.4)d.mode='turn'
 if(d.mode==='pull'){d.dist=outward>Math.max(5,Math.abs(dy)*.16)?Math.hypot(outward,dy):0;d.turn.pull(d.dist,dy)}
 if(d.mode==='turn')d.turn.update(+v.left-dx/(width*1.35))
 },(d,c)=>{
 if(!d.turn)return
 if(d.mode==='pull'){
 if(!c&&d.dist>=d.turn.threshold)return d.turn.detach()
 v.page.children[+v.left].classList.remove('stretch')
 }
 const speed=d.d/Math.max(1,performance.now()-d.started)
 const rate=!c&&d.mode==='turn'?limit(.7+speed*.65,.75,1.5):1
 d.turn.release(c,d.d<6,rate)
 })
 v.el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();startTurn(v)?.finish(!v.left)}}
 }
 if(l)control('‹ 戻す',()=>startTurn(l)?.finish(false))
 if(removed.length)control('取り消す',()=>{if(!locked)undo()})
 if(r)control('めくる ›',()=>startTurn(r)?.finish(true),true)
 else control('先頭へ',()=>{idx=0;render()},true)
 hint.textContent=(notice?notice+'　':'')+'中央へめくる ／ 外へ引いて外す'
 if(removed.length)control('全て戻す',()=>{sound('metal');removed=[];idx=0;notice='';render()})
}
function place(o){
 const e=o.el;e.classList.toggle("compact",cw<210)
 e.style.width=cw+'px';e.style.height=ch+'px'
 e.style.left=((o.x-.5)*(W-cw)*zoom+(W-cw)/2+panX*W)+'px';e.style.top=((o.y-.5)*(H-ch)*zoom+(H-ch)/2+panY*H)+'px';e.style.zIndex=o.z
 e.style.transform='scale('+zoom+') rotate('+o.r+'deg)'
 e.querySelector('.sheet3').style.transform='rotateY('+(o.back?180:0)+'deg)'
 e.querySelectorAll('.face3').forEach((f,i)=>{f.inert=i!==+o.back})
}
const tilt=()=>Math.random()*17-8.5
function spread(){
 grid=false;zoom=1
 panX=panY=0
 pool=deck.slice();laid=[];z=2
 const cols=W>H?3:2
 for(let i=0;i<Math.min(deck.length,cols*2);i++){
 laid.push({id:pool.shift(),x:.035+(i%cols)*(.74/(cols-1))+Math.random()*.05,y:.08+Math.floor(i/cols)*.46+Math.random()*.1,r:tilt(),back:false,z:z++})
 }
}
function layoutAll(){
 if(!deck.length){render();return}
 deskReady=true
 grid=true;panX=panY=0;pool=[];z=2
 const sequence=deck.slice().sort((a,b)=>a-b)
 if(shuffled)for(let i=sequence.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[sequence[i],sequence[j]]=[sequence[j],sequence[i]]}
 laid=sequence.map(id=>({id,x:0,y:0,r:tilt()*.86,jx:Math.random()-.5,jy:Math.random()-.5,z:z++,back:false}))
 fitCards()
 render()
}
function fitCards(){
 const n=laid.length
 let best=0,cols=1
 for(let c=1;c<=n;c++){
 const size=Math.min((W-16)/c,(H-82)/Math.ceil(n/c)/.59,330)
 if(size>best){best=size;cols=c}
 }
 cw=best*.915;ch=cw*.59
 const rows=Math.ceil(n/cols)
 laid.forEach((o,i)=>{
 const count=Math.min(cols,n-Math.floor(i/cols)*cols)
 o.x=(W/2+(i%cols-(count-1)/2)*best+o.jx*best*.123-cw/2)/(W-cw)
 o.y=(H/2-29+(Math.floor(i/cols)-(rows-1)/2)*best*.59+o.jy*best*.068-ch/2)/(H-ch)
 })
}
function tableView(){
 board.style.perspective='none'
 const tools=document.createElement('div')
 tools.id='zoomTools'
 tools.innerHTML='<button aria-label="縮小">−</button><button aria-label="標準倍率に戻す">'+Math.round(zoom*100)+'%</button><button aria-label="拡大">＋</button>'
 board.append(tools)
 const [minus,home,plus]=tools.children
 function scaleTo(v){
 const k=v/zoom,reach=Math.max(0,(v/.4-1)/2);panX=limit(panX*k,-reach,reach);panY=limit(panY*k,-reach,reach);zoom=v;render()
 }
 minus.disabled=zoom<=.4;plus.disabled=zoom>=1.4
 minus.onclick=()=>scaleTo(Math.max(.4,Math.round((zoom-.2)*10)/10))
 plus.onclick=()=>scaleTo(Math.min(1.4,Math.round((zoom+.2)*10)/10))
 home.onclick=()=>{panX=panY=0;scaleTo(1)}
 const surface=document.createElement('div')
 surface.style.cssText='position:absolute;inset:0;touch-action:pinch-zoom'
 board.prepend(surface)
 let topCard
 gesture(surface,d=>{d.x0=panX;d.y0=panY},(d,dx,dy)=>{
 const reach=Math.max(0,(zoom/.4-1)/2)
 panX=limit(d.x0+dx/W,-reach,reach);panY=limit(d.y0+dy/H,-reach,reach)
 laid.forEach(place);if(topCard)place(topCard)
 },()=>{})
 
 if(grid&&cw>0){cw=Math.min(cw,W*.9,H*1.4);ch=cw*.59}
 if(!grid){cw=Math.min(320,W*(W>H?.31:.48),H*.65);ch=cw*.59}
 const tag=document.createElement('div');tag.id='countTag';board.append(tag);tag.hidden=grid
 const deal=()=>{
 if(!pool.length)return
 const obj={id:pool.shift(),x:.15+Math.random()*.52,y:.14+Math.random()*.5,r:tilt(),z:z++,back:false}
 laid.push(obj);render()
 }
 function mount(o,pile){
 const e=card(o.id);o.el=e;place(o)
 if(pile)e.classList.add('pile')
 function lift(){
 if(!pile)return
 pile=false;fronts.hidden=false;topCard=null;e.classList.remove('pile');pool.shift();laid.push(o);stack()
 }
 function flip(){sound('flip');lift();o.back=!o.back;speakFace(o);o.z=z++;place(o)}
 e.onkeydown=ev=>{if(ev.target===e&&ev.key==='Enter')flip()}
 gesture(e,d=>{
 d.x0=o.x;d.y0=o.y;d.r=o.r;d.pile=pile;if(pile)sound('draw');lift();o.z=z++;place(o);e.classList.add('lift')
 },(d,dx,dy)=>{
 if(!d.pile&&!d.heard&&Math.hypot(dx,dy)>6){sound('lift');d.heard=true}
 const bound=(size,len)=>(size/.4-len*1.24)/(2*(size-len))
 const bx=bound(W,cw),by=bound(H,ch)
 o.x=limit(d.x0+dx/zoom/(W-cw),.5-bx,.5+bx);o.y=limit(d.y0+dy/zoom/(H-ch),.5-by,.5+by)
 o.r=limit(d.r+dx*.03+dy*.013,-14,14);place(o)
 },(d,cancel)=>{
 e.classList.remove('lift')
 if(cancel){o.x=d.x0;o.y=d.y0;o.r=d.r}
 else if(d.d<6){
 if(d.pile){o.x=.2+Math.random()*.4;o.y=.18+Math.random()*.46;o.r=tilt()}
 else flip()
  }else{
 const a=e.getBoundingClientRect()
 const stacked=laid.some(b=>{if(b===o||!b.el)return false
 const r=b.el.getBoundingClientRect()
 return Math.abs(a.left-r.left)<a.width*.65&&Math.abs(a.top-r.top)<a.height*.65})
 sound(stacked?'stack':'put')
 o.r=limit(o.r*.55+tilt()*.6,-13,13)}
 place(o)
 })
 }
 function stack(){
 tag.textContent='山札　'+pool.length+' 枚'
 if(pool.length)mount(topCard={id:pool[0],x:.97,y:.80,r:2,z:1,back:false},true)
 sync()
 }
 laid.forEach(o=>mount(o,false));stack()
 actions.classList.add('layoutActions')
 const trigger=control('配置 ▾',()=>{menu.hidden=!menu.hidden;trigger.setAttribute('aria-expanded',!menu.hidden)},true)
 const menu=document.createElement('div');menu.id='layoutMenu';menu.hidden=true
 actions.append(menu)
 for(const [name,fn] of [
 ['順番どおりに並べる',()=>{sound('spread');shuffled=false;layoutAll()}],
 ['シャッフルして並べる',shuffleTable],
 ['山札にまとめる',()=>{grid=false;zoom=1;panX=panY=0;pool=deck.slice();laid=[];render()}]
 ])menu.append(control(name,fn))
 const fronts=control('すべて表向き',()=>{laid.forEach(o=>{o.back=false;place(o)});menu.hidden=true})
 fronts.hidden=!laid.length
 hint.textContent=''
}
let activity=0,sorting=null,pairs=null
const picker=document.createElement('div')
picker.id='activities'
$('#prefs').prepend(picker)
;['並べる','仕分け','ペア合わせ'].forEach((name,i)=>{
 const b=document.createElement('button')
 const icon=[symbols[2],
 '<path d="M15 3v4L6 15m9-8 9 8M6 10v5h5m8 0h5v-5"/><rect x="1" y="19" width="11" height="7" rx="1"/><rect x="18" y="19" width="11" height="7" rx="1"/>',
 '<rect x="1" y="4" width="14" height="18" rx="2"/><rect x="15" y="8" width="14" height="18" rx="2"/><g fill="currentColor" stroke="none" font-size="11" font-weight="bold" text-anchor="middle"><text x="8" y="17">A</text><text x="22" y="21">あ</text></g>'][i]
 b.title=name;b.setAttribute('aria-label',name)
 b.innerHTML='<svg viewBox="0 0 30 30" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">'+icon+'</svg><span>'+(i===2?'ペア':name)+'</span>'
 b.onclick=()=>{if(activity===i)return;if(drag)return;stopVoice();shiftDesk(()=>{activity=i;activate()},Math.sign(i-activity))}
 picker.append(b)
})
function randomize(a){
 for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a
}
function openPile(i,s){
 const list=s.history.filter(o=>o.bin===i)
 if(!list.length)return
 const dialog=document.createElement('dialog')
 dialog.className='spreadDialog'
 const close=document.createElement('button')
 close.textContent='閉じる';close.onclick=()=>dialog.close()
 const title=document.createElement('strong');title.textContent=states[i]+'　'+list.length+'枚'
 dialog.append(title,close)
 const cards=document.createElement('div');dialog.append(cards)
 for(const item of list){
 const b=document.createElement('button')
 b.textContent=words[item.id][0]
 b.lang='en'
 b.style.transform='rotate('+tilt()*.32+'deg)'
 b.onclick=()=>{
 const index=s.history.indexOf(item)
 if(index<0)return
 sound('draw')
 s.history.splice(index,1)
 let k=s.slots.findIndex(o=>!o)
 if(k<0){k=Math.floor(s.slots.length/2);s.todo.unshift(s.slots[k].id)}
 s.slots[k]={id:item.id,back:false}
 dialog.close();render()
 }
 cards.append(b)
 }
 document.body.append(dialog);dialog.onclose=()=>dialog.remove();dialog.showModal()
}
function tray(label,items,x,y,width,height,tint){
 const el=document.createElement('div')
 el.className='tray'
 Object.assign(el.style,{left:x+'px',top:y+'px',width:width+'px',height:height+'px'})
 el.style.setProperty('--tape',tint)
 el.innerHTML='<strong>'+label+'　'+items.length+'</strong>'
 const count=Math.min(items.length,6)
 for(let i=0;i<count;i++){
 const page=document.createElement('i')
 page.style.transform='translateY('+(-i*2)+'px) rotate('+[2,-3,4,-1,3,-2][i]+'deg)'
 if(i===count-1)page.textContent=words[items.at(-1)][0]
 el.append(page)
 }
 board.append(el)
 return el
}
function fly(el,target,delay=0,duration=330){
 // The final transform is relative to the slot, not to the dragged rectangle.
 const x=target.offsetLeft+target.offsetWidth/2-el.offsetLeft-el.offsetWidth/2
 const y=target.offsetTop+target.offsetHeight*.675-el.offsetTop-el.offsetHeight/2
 const scale=Math.min(.9,target.offsetWidth*.76/el.offsetWidth,target.offsetHeight*.51/el.offsetHeight)
 el.style.pointerEvents='none'
 el.animate([{transform:getComputedStyle(el).transform},{transform:'translate('+x+'px,'+y+'px) scale('+scale+') rotate(-2deg)'}],{delay,duration,fill:'forwards',easing:'cubic-bezier(.23,.7,.3,1)'})
}
function sortView(){
 const s=sorting??={todo:shuffled?randomize(deck.slice()):deck.slice(),history:[]}
 s.slots??=s.todo.splice(0,5).map(id=>({id,back:false}))
 // The pile records a decision independently of the four mastery levels.
 const count=()=>s.todo.length+s.slots.filter(Boolean).length
 const bins=[],labels=groups
 let selected=null
 function refresh(i){
 const prev=bins[i]
 const b=bins[i]=tray(labels[i],s.history.filter(a=>a.bin===i).map(a=>a.id),W*(i*.25+.009),H*.59,W*.232,H*.38,['#bbddf0','#f7bec6','#fbe599','#deded9'][i])
 b.dataset.bin=i
 if(prev){prev.replaceChildren(...b.children);b.remove();bins[i]=prev;return}
 b.onclick=e=>{if(selected!==null&&!e.target.closest('i'))drop(selected,i);else openPile(i,s)}
 b.setAttribute('role','button');b.tabIndex=0
 b.onkeydown=e=>{if(e.key==='Enter')b.click()}
 }
 labels.forEach((_,i)=>refresh(i))
 const undo=control('↶ 戻す',()=>{
 if(drag||!s.history.length)return
 const last=s.history.pop(),o=s.slots[last.slot]
 if(o)s.todo.unshift(o.id)
 s.slots[last.slot]={id:last.id,back:last.back}
 sound('draw');render()
 })
 undo.hidden=!s.history.length
 if(!count()){
 const msg=document.createElement('div')
 msg.className='empty';msg.style.bottom='48%';msg.textContent='仕分け完了！'
 board.append(msg);hint.textContent='山をタップするとカードを取り出せます。'
 control('もう一周',()=>{sorting=null;activate()},true)
 return
 }
 function guide(){hint.textContent='残り '+count()+' 枚　カードを山へドラッグ。山のカードをタップして取り出せます。'}
 guide()
 const total=s.slots.length,cols=W>H*1.85?total:Math.min(total,W<H*.65?2:3)
 const lines=Math.ceil(total/cols),width=Math.min(W*.91/cols,H*.49/lines/.58,360),height=width*.58
 function drop(slot,i){
 const o=s.slots[slot]
 if(!o||drag)return
 const {id,el,back}=o
 if(classify(rowsData[id])!==i){
 sound('wrong')
 const from=getComputedStyle(el).transform
 el.style.transform=o.home
 el.animate([{transform:from},{transform:from+' translateX(-7px)'},{transform:from+' translateX(7px)'},{transform:o.home}],{duration:410})
 return
 }
 s.history.push({id,bin:i,slot,back})
 s.slots[slot]=s.todo.length?{id:s.todo.shift(),back:false}:null
 if(selected===slot)selected=null
 undo.hidden=false
 
 el.classList.remove('chosen','practice')
 el.querySelectorAll('.tick').forEach(b=>b.hidden=true)
 el.style.zIndex=++z
 fly(el,bins[i])
 sound('put',.29)
 if(s.slots[slot])sound('slide',.07)
 if(!count())sound('sorted',.47)
 guide();persist()
 mount(s.slots[slot],slot,true)
 setTimeout(()=>{
 if(!el.isConnected)return
 el.remove()
 if(!count())render()
 else refresh(i)
 },340)
 }
 function mount(o,slot,fresh=false){
 if(!o)return
 const el=o.el=card(o.id)
 el.classList.add('practice','compact')
 el.dataset.slot=slot
 const line=Math.floor(slot/cols),n=Math.min(cols,total-line*cols)
 const home=o.home='rotate('+[-3,1.6,-1.8,2.4,-2][slot]+'deg)'
 Object.assign(el.style,{width:width+'px',height:height+'px',left:(W/2-width/2+(slot%cols-(n-1)/2)*width*1.08)+'px',top:(H*.29-height/2+(line-(lines-1)/2)*height*1.15)+'px',transform:home})
 const sheet=el.querySelector('.sheet3')
 function face(){sheet.style.transform='rotateY('+(o.back?180:0)+'deg)'}
 face()
 for(const t of el.querySelectorAll('strong')){
 let size=parseFloat(getComputedStyle(t).fontSize)
 while(size>8&&(t.scrollWidth>width*.91||t.scrollHeight>height*.62))t.style.fontSize=(size-=.5)+'px'
 }
 if(fresh&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
 const distance=el.offsetTop+height+30,drift=(Math.random()-.5)*width*.32
 el.style.zIndex=++z
 const slide=el.animate([
 {transform:'translate('+drift+'px,-'+distance+'px) rotate('+(drift*.26)+'deg)',boxShadow:'0 16px 24px #44260750',easing:'cubic-bezier(.21,.57,.34,1)'},
 {offset:.86,transform:'translateY(2px) '+home,boxShadow:'0 4px 7px #44260745'},
 {transform:home,boxShadow:getComputedStyle(el).boxShadow}
 ],{duration:420+distance*.24})
 el.addEventListener('pointerdown',()=>slide.cancel(),{once:true})
 }
 function flip(){
 if(selected!==null)s.slots[selected]?.el.classList.remove('chosen')
 selected=slot;el.classList.add('chosen');o.back=!o.back;speakFace(o);face()
 }
 el.onkeydown=e=>{if(e.key==='Enter')flip()}
 gesture(el,()=>{el.style.zIndex=++z;el.classList.add('lift')},(d,x,y)=>{
 const r=board.getBoundingClientRect()
 d.bin=d.y+y-r.top>H*.565?limit(Math.floor((d.x+x-r.left)*4/W),0,3):-1
 el.style.transform='translate('+x+'px,'+y+'px) rotate(3deg)'
 bins.forEach((b,i)=>b.classList.toggle('over',d.bin===i))
 },(d,cancel)=>{
 el.classList.remove('lift')
 bins.forEach(b=>b.classList.remove('over'))
 if(!cancel&&d.d>=6&&d.bin>=0)return drop(slot,d.bin)
 el.style.transform=home
 if(!cancel&&d.d<6)flip()
 })
 }
 s.slots.forEach((o,i)=>mount(o,i))
}
function note(title){
 const el=document.createElement('div')
 el.className='deskNote'
 const text=document.createElement('strong');text.textContent=title;el.append(text);board.append(el)
 if(!reduced())el.animate([{translate:'5px -85px',opacity:0},{translate:'0 0',opacity:1}],{duration:340,easing:'ease-out'})
 return el
}
function matchView(){
 const s=pairs??={todo:randomize(deck.slice()),done:[],batch:null}
 const held=s.held??=[]
 

 if(s.review!=null){s.review=null;s.batch=null}
 if(!s.batch){
 const ids=[]
 for(const id of s.todo){
 if(ids.some(k=>words[k].some((w,j)=>w.trim().toLowerCase()===words[id][j].trim().toLowerCase())))continue
 ids.push(id)
 if(ids.length>=Math.min(10,Math.max(3,Math.floor(W*H/38000))))break
 }
 s.todo=s.todo.filter(id=>!ids.includes(id))
 s.batch=randomize(ids.flatMap(id=>[0,1].map(side=>({id,side,r:tilt()*.46}))))
 }
 const wide=W>H*1.25,area=wide?W*.61:W,height=wide?H:H*.71,offset=wide?W*.22:0
 const cards=s.batch
 const pending=cards.filter(c=>!s.done.includes(c.id))
 const left=pending.filter(c=>!held.includes(c.id))
 const pile=tray('正解',s.done,wide?W*.831:W*.64,wide?H*.27:H*.795,wide?W*.16:W*.34,wide?H*.46:H*.19,'#b0dfc8')
 const missed=tray('まだ覚えていない',[],wide?W*.009:W*.02,wide?H*.09:H*.72,wide?W*.20:W*.60,wide?H*.82:H*.27,'#fff')
 missed.id='missed'
 missed.firstChild.textContent='まだ覚えていない　'+held.length+'組'
 if(held.length){
 function restore(ids){
 if(locked||drag||s.retry)return
 sound('draw');s.held=held.filter(id=>!ids.includes(id))
 for(const id of ids)if(!cards.some(c=>c.id===id))for(const side of [0,1])cards.push({id,side,r:tilt()*.46})
 const x=missed.offsetLeft+missed.offsetWidth/2,y=missed.offsetTop+missed.offsetHeight*.65
 render()
 cards.filter(c=>ids.includes(c.id)).forEach((c,i)=>{
 c.el.animate([{translate:(x-c.x)+'px '+(y-c.y)+'px',scale:'.7'},{translate:'0 0',scale:'1'}],{duration:320,delay:i*24,fill:'backwards',easing:'ease-out'})
 })
 }
 for(const id of [...held].reverse()){
 const b=document.createElement('button')
 for(const word of words[id]){
 const line=document.createElement('span');line.textContent=word;b.append(line)
 }
 b.onclick=()=>restore([id]);missed.append(b)
 }
 if(held.length>1&&left.length)control('すべて戻す',()=>restore([...held]))
 }
 hint.textContent=held.length?'正しい組を左に表示しています。タップで1組ずつ戻せます。':'英日を重ねるか順にタップ。空いた場所にも移動できます。'
 let locked=false
 const live=()=>board.contains(pile)&&!dlg.hidden&&s===pairs
 if(!left.length){
 hint.textContent=''
 if(s.todo.length){
 const msg=document.createElement('div');msg.className='empty'
 Object.assign(msg.style,{left:offset+'px',width:area+'px',height:height+'px'})
 msg.textContent='残り '+s.todo.length+' 組'
 board.append(msg)
 control('次の組へ ›',()=>{s.batch=null;render()},true)
 return
 }
 const total=new Set([...s.done,...held]).size,wrong=held.length
 const memo=note('All done!')
 if(!wide)memo.style.top='35%'
 const score=document.createElement('div')
 score.className='redScore';score.textContent=(total-wrong)+' / '+total
 memo.append(score,'正解 '+(total-wrong)+'組　 間違い '+wrong+'組')
 if(!wrong){
 const flower=inkMark(score,true)
 const path=flower.firstChild
 let d=''
 for(let i=0;i<=300;i++){
 const t=i*Math.PI/150,r=40+5*Math.cos(12*t)
 d+=(i?'L':'M')+(50+r*Math.cos(t))+' '+(50+r*Math.sin(t))
 }
 path.setAttribute('d',d+' M79 50 A29 29 0 1 1 78 45 Q72 66 55 72')
 path.setAttribute('stroke-width','3')
 }
 function replay(ids){
 if(locked)return
 locked=true
 const origins=new Map(ids.map(id=>[id,(held.includes(id)?missed:pile).getBoundingClientRect()]))
 pairs={todo:randomize(ids.slice()),done:[],batch:null,round:ids.slice(),subset:ids!==deck}
 sound('shuffle');render()
 if(reduced())return
 pairs.batch.forEach((c,i)=>{
 const a=origins.get(c.id),b=c.el.getBoundingClientRect()
 const delta=(x,y)=>'translate('+(x-b.left-b.width/2)+'px,'+(y-b.top-b.height/2)+'px) scale(.68)'
 const r=board.getBoundingClientRect()
 c.el.animate([{transform:delta(a.left+a.width/2,a.top+a.height*.6)},{transform:delta(r.left+W/2,r.top+height/2),offset:.46},{transform:c.el.style.transform}],{duration:640,delay:i*13,fill:'backwards',easing:'ease-in-out'})
 })
 }
 if(wrong)control('間違えたカードだけもう一度',()=>replay([...held]),true)
 control('すべてのカードでもう一度遊ぶ',()=>replay(deck),!wrong)
 return
 }
 let cols=1,size=0
 for(let c=1;c<=cards.length;c++){
 const v=Math.min((area-12)/c,(height-12)/Math.ceil(cards.length/c)/.57,300)
 if(v>size){size=v;cols=c}
 }
 const width=size*.93,h=size*.51
 let selected=null
 function finish(a,b,correct,retry){
 locked=true;delete s.retry
 a.el.classList.remove('retrying')
 a.el.retryShake?.cancel()
 a.el.querySelector('.timeLine')?.remove()
 const moving=correct?[a,b]:[a,b].flatMap(c=>[c,left.find(other=>other.id===c.id&&other.side!==c.side)])
 if(correct){
 s.done.push(a.id)
 if(!retry)setLevel(a.id,Math.max(2,level(a.id)))
 sound('pair')
 if(!s.todo.length&&!held.length&&left.length===2)sound('matched',.55)
 }else{
 held.push(a.id,b.id)
 for(const c of [a,b])setLevel(c.id,0)
 }
 persist()
 moving.forEach((c,i)=>{
 c.el.style.zIndex=++z
 if(correct)inkMark(c.el,true)
 fly(c.el,correct?pile:missed,correct?235+i*42:Math.floor(i/2)*360+i%2*80,correct?225:540)
 })
 setTimeout(()=>{if(live())render()},correct?515:1000)
 }
 function retryWindow(){
 const r=s.retry
 const first=left.find(c=>c.id===r.id&&c.side===r.side)
 const other=left.find(c=>c.id===r.other&&c.side!==r.side)
 if(!first||!other){delete s.retry;persist();return}
 hint.textContent='もう一度！　浮いたカードの相手を選ぼう'
 first.el.classList.add('retrying')
 first.el.style.zIndex=++z
 const pencil=document.createElement('i')
 pencil.className='timeLine';first.el.append(pencil)
 const remaining=Math.max(0,r.until-Date.now())
 const timing={duration:5000,delay:remaining-5000,fill:'both'}
 pencil.animate([
 {transform:'scaleX(1)',backgroundColor:'#ee8413'},
 {offset:.4,backgroundColor:'#ef571c'},
 {offset:.8,backgroundColor:'#da2020'},
 {transform:'scaleX(0)',backgroundColor:'#da2020'}
 ],timing)
 if(!reduced()){
 const frames=[]
 for(const [start,end,cycles,angle] of [[0,2000,2,1],[2000,4000,6,1.25],[4000,5000,5,1.45]]){
 for(let k=0;k<cycles*4;k++){
 frames.push({offset:(start+(end-start)*k/(cycles*4))/5000,rotate:([0,angle,0,-angle][k%4])+'deg'})
 }
 }
 frames.push({offset:1,rotate:'0deg'})
 first.el.retryShake=first.el.animate(frames,timing)
 }
 function expire(){
 if(!live()||s.retry!==r)return
 if(drag){drag.cancelled=true;drag=null}
 sound('miss');finish(first,other,false,true)
 }
 setTimeout(expire,remaining)
 }
 function choose(a,b,tapped=false){
 if(locked)return
 selected?.el.classList.remove('chosen')
 if(s.retry){
 const r=s.retry,first=left.find(c=>c.id===r.id&&c.side===r.side)
 const pick=a===first?b:a
 if(!pick||pick.side===first.side||Date.now()>=r.until)return
 selected=null
 if(pick.id===first.id)return finish(first,pick,true,true)
 locked=true;delete s.retry;sound('miss')
 const original=left.find(c=>c.id===r.other&&c.side!==r.side)
 inkMark(pick.el,false);inkMark(first.el,false)
 setTimeout(()=>{if(live())finish(first,original,false,true)},250)
 return
 }
 if(!b||a.side===b.side){
 selected=a===b?null:a;if(selected)sound('select');selected?.el.classList.add('chosen');return
 }
 selected=null
 if(a.id===b.id)return finish(a,b,true,false)
 const first=tapped?b:a,other=tapped?a:b
 locked=true;sound('miss')
 const marks=[inkMark(a.el,false),inkMark(b.el,false)]
 setTimeout(()=>{
 if(!live())return
 marks.forEach(m=>m.remove())
 a.el.style.transform='rotate('+a.r+'deg)'
 locked=false
 s.retry={id:first.id,side:first.side,other:other.id,until:Date.now()+5000}
 persist();retryWindow()
 },310)
 }
 cards.forEach((o,i)=>{
 if(!left.includes(o))return
 const e=o.el=document.createElement('div')
 e.className='tile pairCard';e.tabIndex=0;e.setAttribute('role','button')
 const t=document.createElement('strong')
 t.lang=o.side?'ja':'en';t.textContent=words[o.id][o.side]
 e.append(t);board.append(e)
 o.x=offset+area/2+(i%cols-(cols-1)/2)*size
 o.y=height/2+(Math.floor(i/cols)-(Math.ceil(cards.length/cols)-1)/2)*size*.57
 const home='rotate('+o.r+'deg)'
 Object.assign(e.style,{left:o.x-width/2+'px',top:o.y-h/2+'px',width:width+'px',height:h+'px',transform:home,borderColor:o.side?'#c28245':'#296a71'})
 let fs=Math.min(26,width*.125)
 t.style.fontSize=fs+'px'
 while(fs>8&&(t.scrollHeight>h*.81||t.scrollWidth>width*.91))t.style.fontSize=--fs+'px'
 e.onkeydown=ev=>{if(ev.key==='Enter')choose(o,selected,true)}
 gesture(e,()=>{e.style.zIndex=++z;e.classList.add('lift')},(d,x,y)=>{
 if(locked)return
 const col=Math.round((o.x+x-offset-area/2)/size+(cols-1)/2)
 const row=Math.round((o.y+y-height/2)/(size*.57)+(Math.ceil(cards.length/cols)-1)/2)
 d.slot=col>=0&&col<cols&&row>=0?row*cols+col:-1
 d.target=left.find(b=>b!==o&&Math.abs(b.x-o.x-x)<size*.5&&Math.abs(b.y-o.y-y)<size*.285)
 e.style.transform='translate('+x+'px,'+y+'px) rotate(3deg)'
 left.forEach(b=>b.el.classList.toggle('over',b===d.target))
 },(d,cancel)=>{
 e.classList.remove('lift')
 left.forEach(b=>b.el.classList.remove('over'))
 if(!cancel&&!locked&&d.d>=6&&d.target&&d.target.side!==o.side ){
 if(s.retry)e.style.transform=home
 return choose(o,d.target)
 }
 if(!cancel&&!locked&&d.d>=6&&!d.target&&cards[d.slot]&&!left.includes(cards[d.slot])){
 sound('put')
 ;[cards[i],cards[d.slot]]=[cards[d.slot],cards[i]]
 render();return
 }
 e.style.transform=home
 if(!cancel&&!locked&&(d.d<6||d.target))choose(o,d.d<6?selected:d.target,d.d<6)
 })
 })
 if(s.retry)retryWindow()
}

function render(){
 board.classList.toggle('sortDesk',table&&activity===1)
 picker.hidden=!table
 Array.from(picker.children).forEach((b,i)=>pressed(b,i===activity))
 $('#orderChoice').hidden=table&&activity!==0
 $('#frontSide').hidden=table&&activity===2
 board.style.perspective='none'

 drag=null;board.replaceChildren();actions.replaceChildren()
 $('#orderBtn').hidden=!table
 pressed($('#orderBtn'),!shuffled)
 pressed($('#randomBtn'),table&&shuffled)
 pressed($('#ringTab'),!table);pressed($('#tableTab'),table);pressed($('#filterBtn'),only)
 pressed($('#jSide'),ja);pressed($('#eSide'),!ja)
 actions.classList.remove('layoutActions')
 if(!deck.length&&!(!table&&removed.length)&&!(table&&((activity===1&&sorting?.history.length)||(activity===2&&pairs?.review!=null)))){board.innerHTML=table&&activity===2?'<div class="empty">復習するペアはありません。</div>':'<div class="empty">全'+words.length+'語、覚えました！</div>';hint.textContent='';}
 else if(table&&activity===1)sortView()
 else if(table&&activity===2)matchView()
 else if(table)tableView()
 else ringView()
 sync();persist()
}
let deskReady=false,returnY=0
function closeView(){
 if(dlg.hidden)return
 pinching=false;drag=null;dlg.hidden=true
 document.documentElement.classList.remove('cardView')
 main.hidden=false;panel.hidden=false
 positionPanel();draw()
 window.scrollTo(0,returnY)
}
const bar=document.createElement('div')
bar.id='common'
const filters=document.createElement('div')
filters.innerHTML='<button>全語</button><button>復習</button>'
const extra=document.createElement('div')
extra.append($('#mix'),$('#original'),erase)
const meter=document.createElement('div')
const help=document.createElement('button')
help.id='how';help.textContent='?';help.setAttribute('aria-label','使い方')
meter.append(speaker,help)
const guideDialog=document.createElement('dialog')
guideDialog.id='guide13'
guideDialog.setAttribute('aria-labelledby','guideTitle')
document.body.append(guideDialog)
guideDialog.addEventListener('click',e=>{
 if(e.target!==guideDialog)return
 const r=guideDialog.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)guideDialog.close()
})
help.onclick=()=>{
 stopVoice()
 const page=dlg.hidden?0:!table?1:activity+2
 const titles=['赤シート','リング','並べる','仕分け','ペア合わせ']
 const tips=[
 '左上のシートを長押しで色を変更。ドラッグで移動、右下の角でサイズ変更。左の□で習得度を変更。<br>ENで鉛筆を押して手書きし、「判定」で答え合わせ。下線は消しゴムでなぞって消せます。',
 '中央に向かってめくり、裏で答えを確認します。左右どちらのカードも外側に引くと外れ、習得度が1段階上がります。四隅の山をタップして、戻すカードを選べます。「取り消す」で直前のカードと習得度を戻せます。',
 'タップで裏返し、ドラッグで移動。「配置」で順番・シャッフル・山札を選び、山札をタップして1枚引きます。余白をドラッグして机を移動し、＋／−で倍率を調整します。',
 '英語を見て、品詞の山へドラッグ。違う場合は元の位置に戻ります。タップで日本語を確認できます。習得度は変わりません。',
 '英語と日本語を重ねるか、順にタップ。空いた場所へドラッグして並べ替えられます。正解は○（◎は維持）。×の後は5秒以内に選び直せます。選び直して正解なら習得度を維持。時間切れか再度の誤答で最初の2組が未習得になり、左に移ります。'
 ]
 guideDialog.innerHTML='<form method="dialog"><h2 id="guideTitle">'+titles[page]+'の使い方</h2><button aria-label="閉じる">×</button></form><section><p>'+tips[page]+'</p><h3>習得度</h3><div>'+states.map((v,i)=>'<span data-level="'+i+'">'+v+'</span>').join('')+'</div><p>ENは英語、JPは日本語が表です。「復習」には◎以外が出ます。学習記録はこのブラウザに保存されます。</p></section>'
 const movie=document.createElement('video')
 movie.controls=true;movie.playsInline=true;movie.preload='none'
 movie.src='Sagami_Vocab_90s_Handwriting.mp4'
 movie.setAttribute('aria-label','単語帳の使い方 90秒')
 movie.style.cssText='display:block;width:100%;aspect-ratio:16/9;background:#102f35;border-radius:12px'
 const watch=document.createElement('button')
 watch.textContent='▶ 紹介動画を見る（90秒）'
 watch.style.cssText='width:100%;border:none;border-radius:12px;margin-top:12px;font-size:16px;background:#115566;color:white;height:46px;float:none'
 watch.onclick=()=>{watch.replaceWith(movie);movie.play().catch(()=>{});body.scrollTop=body.scrollHeight}
 const body=guideDialog.querySelector('section')
 if(page===3||page===4){
 body.querySelector('h3').remove()
 body.querySelector('div').remove()
 body.lastElementChild.remove()
 }
 if(page===0)body.lastElementChild.textContent='ENは英語、JPは日本語を隠します。復習は◎以外。'
 body.append(watch)
 guideDialog.onclose=()=>{movie.pause();movie.removeAttribute('src');movie.load()}
 guideDialog.showModal()
}

const quiz=document.createElement('button')
quiz.id='quiz'
quiz.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M4 2h11l5 5v15H4zM15 2v6h5M7 10h5M7 14h5M7 18h4"/><circle cx="16.5" cy="16" r="3.5" stroke="#e54551"/></svg>テスト'
const noteHost=document.createElement('note-tools')
bar.append(topbar,$('#switch'),filters,picker,extra,noteHost,quiz,meter)
const stopNotes=installNotes({main,paper,copy,host:noteHost,rows:layouts[0].rows,key,filtered:()=>only||main.classList.contains('mixed'),prepare:()=>setErase(false)})
quiz.onclick=()=>{
 if(!dlg.hidden||document.querySelector('#testRoom'))return
 stopVoice();persist();unlock()
 const room=document.createElement('dialog'),frame=document.createElement('iframe')
 room.id='testRoom';frame.title='単語テスト'
 const root=document.documentElement,vv=window.visualViewport
 const fitRoom=()=>{
 if(!room.open||vv&&vv.scale!==1)return
 const height=Math.round(vv?.height||innerHeight)
 const top=Math.round(vv?.offsetTop||0)
 room.style.top=top+'px'
 room.style.height=height+'px'
 const doc=frame.contentDocument,field=doc?.activeElement
 if(field?.tagName==='INPUT'){
 const r=field.getBoundingClientRect()
 if(r.bottom>height-8||r.top<8)frame.contentWindow.scrollBy(0,r.top-height/2)
 }
 }
 const resize=()=>requestAnimationFrame(fitRoom)
 const y0=scrollY
 let exit,closing=false
 const leave=()=>{
 if(closing)return
 closing=true
 const finish=()=>{
 room.close();room.remove()
 vv?.removeEventListener('resize',resize)
 vv?.removeEventListener('scroll',resize)
 window.removeEventListener('resize',resize)
 root.classList.remove('testing')
 window.scrollTo(0,y0)
 quiz.focus({preventScroll:true})
 }
 if(reduced())return finish()
 sound('slideSheet')
 frame.animate([{transform:'none'},{transform:'translateY(-108%) rotate(-2deg)'}],{duration:370,easing:'ease-in',fill:'forwards'}).finished.then(finish)
 }
 room.oncancel=e=>{e.preventDefault();if(exit)exit();else leave()}
 const failed=()=>{leave();alert('テストを開けませんでした。再読み込みしてください。')}
 frame.onerror=failed
 frame.onload=()=>{
 if(closing)return
 const tidy=t=>t.replace(/…+|[.]{2,}|[()（）]/g,' ').replace(/\s+/g,' ').trim()
 const bank=words.map(([en,ja],i)=>[tidy(en),ja,alts(i).map(tidy)])
 try{
 exit=frame.contentWindow.beginTest({bank,storeKey:'paperQuiz.v1:'+id,leave,muted:!enabled,toggle:on=>{if(enabled!==on)speaker.click()}})
 }catch{failed();return}
 const paper=frame.contentDocument.querySelector('main')
 frame.style.visibility='visible'
 if(reduced())return
 sound('dealSheet')
 paper.animate([{transform:'translateY(-110%) rotate(-2deg)'},{offset:.84,transform:'translateY(5px) rotate(.2deg)'},{transform:'none'}],{duration:540,easing:'cubic-bezier(.2,.72,.3,1)',fill:'backwards'})
 }
 const page=main.cloneNode(true),rect=main.getBoundingClientRect()
 page.inert=true
 Object.assign(page.style,{position:'absolute',margin:0,width:rect.width+'px',left:rect.left+'px',top:rect.top+'px'})
 frame.src='quiz.html?v=23'
 room.append(page);document.body.append(room);room.showModal()
 root.classList.add('testing')
 vv?.addEventListener('resize',resize)
 vv?.addEventListener('scroll',resize)
 window.addEventListener('resize',resize)
 fitRoom()
 function deal(){page.remove();if(!closing)room.append(frame)}
 if(reduced())deal()
 else{
 sound('slideSheet')
 page.animate([{transform:'none'},{transform:'translateY('+(innerHeight-rect.top+100)+'px) rotate(3deg)'}],{duration:440,easing:'ease-in',fill:'forwards'}).finished.then(()=>setTimeout(deal,120))
 }
}

main.before(bar)
dlg.querySelector('nav').hidden=true
$('#tabs').hidden=true
function toolbar(){
 modes.forEach((btn,k)=>pressed(btn,k===Number(!dlg.hidden&&!table?ringJP:!ja)))
 quiz.hidden=!dlg.hidden
 noteHost.hidden=!dlg.hidden||writing;if(noteHost.hidden)stopNotes()
 $('#switch').style.visibility=!dlg.hidden&&table&&activity!==0?'hidden':''
 modes.forEach((b,i)=>b.title=dlg.hidden?(i?'日本語を隠す':'英語を隠す'):(i?'日本語を表にする':'英語を表にする'))
 modes.forEach(b=>b.setAttribute('aria-label',b.title))
 extra.hidden=!dlg.hidden&&table
 $('#original').hidden=!dlg.hidden||!main.classList.contains('mixed')
 picker.hidden=dlg.hidden||!table
 ;[...topbar.children].forEach((b,i)=>pressed(b,i===(dlg.hidden?0:table?2:1)))
 ;[...filters.children].forEach((b,i)=>pressed(b,i===Number(only)))
 erase.hidden=!dlg.hidden||writing||(!main.classList.contains('erasing')&&!paper.querySelector('b u'))
 document.documentElement.style.setProperty('--barH',bar.offsetHeight+'px')
}
new ResizeObserver(()=>document.documentElement.style.setProperty('--barH',bar.offsetHeight+'px')).observe(bar)
// Review and full decks share mastery but retain independent layouts.
const bucket=()=>only?'review12':'all12'
function persist(){
 if(dlg.hidden&&!only&&!writing&&main.clientWidth&&main.clientHeight&&!film.hidden)sheetPosition={x:x/main.clientWidth,y:y/main.clientHeight,w:w/main.clientWidth,h:h/main.clientHeight,jp:main.classList.contains('jp')}
 write('view12',{sheet:sheetPosition,only,activity,ja,ringJP,mixed:main.classList.contains('mixed'),order:Array.from(paper.querySelectorAll('.row')).map(row=>+row.querySelector('input[data-id]').dataset.id)})
 
 write(bucket(),{posSort:true,four:true,ringOrder,idx,removed,grid,laid,pool,z,zoom,panX,panY,cw,ch,shuffled,deskReady,sorting,pairs})
}
function loadSession(){
 const v=read(bucket(),{})
 if(!v.posSort&&v.sorting)write('previous-'+bucket(),v.sorting)
 ringOrder=v.ringOrder;idx=v.idx||0;removed=v.removed||[]
 if(!v.four){
 for(const o of removed)if(o.beforeLevel)o.beforeLevel++
 for(const a of v.sorting?.history||[])if(a.was)a.was++
 }
 grid=!!v.grid;laid=v.laid||[];pool=v.pool||[];z=v.z||2;zoom=v.zoom||1
 panX=v.panX||0;panY=v.panY||0;cw=v.cw;ch=v.ch
 shuffled=!!v.shuffled;deskReady=!!v.deskReady;sorting=v.posSort?v.sorting||null:null;pairs=v.pairs||null
 if(sorting)for(const item of sorting.history)item.bin=classify(rowsData[item.id])
 deck=words.map((_,i)=>i).filter(i=>!only||level(i)!==3)
 notice=''
}
function reconcile(){
 const current=words.map((_,i)=>i).filter(i=>!only||level(i)!==3)
 deck=current
 if(!only)return
 const keep=id=>current.includes(id)
 laid=laid.filter(o=>keep(o.id));pool=pool.filter(keep)
 if(deskReady)for(const id of current)if(!laid.some(o=>o.id===id)&&!pool.includes(id))pool.push(id)
 if(sorting){
 sorting.todo=sorting.todo.filter(keep)
 sorting.slots=sorting.slots.map(o=>o&&!keep(o.id)?null:o)
 for(const id of current)if(!sorting.todo.includes(id)&&!sorting.slots.some(o=>o?.id===id)&&!sorting.history.some(o=>o.id===id))sorting.todo.push(id)
 refill(sorting)
 }
 if(pairs){
 pairs.todo=pairs.todo.filter(keep)
 pairs.batch=pairs.batch?.filter(c=>keep(c.id))||null
 pairs.held=pairs.held?.filter(keep)||[]
 for(const id of current)if((!pairs.subset||pairs.round.includes(id))&&!pairs.todo.includes(id)&&!pairs.done.includes(id)&&!pairs.batch?.some(c=>c.id===id))pairs.todo.push(id)
 if(!pairs.batch?.length&&pairs.todo.length)pairs.batch=null
 if(pairs.review!=null&&pairs.review>=pairs.done.length&&pairs.todo.length){
 pairs.review=null;pairs.batch=null;pairs.done=[]
 }
 }
}
function refill(s){for(let i=0;i<s.slots.length&&s.todo.length;i++)if(!s.slots[i])s.slots[i]={id:s.todo.shift(),back:false}}
function activate(){
 reconcile()
 if(dlg.hidden){filterSheet();toolbar();persist();return}
 toolbar();W=board.clientWidth;H=board.clientHeight
 if(table&&activity===0&&!deskReady&&deck.length)layoutAll()
 else render()
}
filters.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{
 if(+only===i)return
 stopVoice()
 if(writing)finishWriting()
 persist();only=!!i;loadSession();activate()
})
// Two adjacent views on one moving surface, below the stationary toolbar.
function snapshot(){
 const source=dlg.hidden?main:dlg
 const view=source.cloneNode(true)
 const rect=source.getBoundingClientRect()
 const canvases=source.querySelectorAll('canvas')
 view.querySelectorAll('canvas').forEach((c,i)=>{if(c.width&&c.height)c.getContext('2d').drawImage(canvases[i],0,0)})
 Object.assign(view.style,{position:'absolute',margin:0,left:rect.left+'px',width:rect.width+'px',top:(rect.top-bar.getBoundingClientRect().bottom)+'px'})
 if(source===dlg){
 view.style.background=getComputedStyle(board).background
 view.querySelector("#board").style.boxShadow="none"
 view.querySelectorAll("#help,.modeDock").forEach(el=>el.style.visibility="hidden")
 }
 const frame=document.createElement('div')
 frame.style.cssText='position:absolute;inset:0;overflow:hidden'
 frame.append(view)
 return frame
}
function changeMode(i){
 const from=dlg.hidden?0:table?2:1
 if(from===i)return
 document.querySelector('.paperExit')?.remove()
 dlg.querySelectorAll('.oldDesk').forEach(e=>e.remove())
 stopVoice()
 if(writing)finishWriting()
 setErase(false);persist()
 const before=reduced()?null:snapshot()
 if(!i){closeView();activate()}
 else{
 if(dlg.hidden){returnY=scrollY;main.hidden=panel.hidden=true;document.documentElement.classList.add('cardView');dlg.hidden=false}
 table=i===2;pinching=false;drag=null;activate()
 }
 if(!before)return
 const after=snapshot(),dir=Math.sign(i-from)
 const cover=document.createElement('div'),desk=document.createElement('div')
 cover.className='paperExit';cover.inert=true
 cover.style.background=getComputedStyle(board).background
 desk.style.cssText='position:absolute;inset:0'
 after.style.left=dir*100+'%';after.style.width='100%'
 desk.append(before,after);cover.append(desk);document.body.append(cover)
 const anim=desk.animate([{transform:'translateX(0)'},{transform:'translateX('+(-dir*100)+'%)'}],{duration:620,easing:'cubic-bezier(.42,0,.22,1)'})
 anim.onfinish=anim.oncancel=()=>cover.remove()
}
topbar.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>changeMode(i))
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dlg.hidden&&!document.querySelector('dialog[open]'))changeMode(0)})
const swatches=[
 ['赤','#f60e28b8','#a90a22','#da381d','#fa5268'],
 ['青','#1778e5b8','#15559e','#1665be','#59aeff'],
 ['緑','#0aaf6cb8','#08774e','#075439','#51e8aa']]
const tab=topbar.firstElementChild
const fan=document.createElement('div')
fan.id='sheetFan';fan.hidden=true
document.body.append(fan)
function paintFilm(i){
 if(!swatches[i])i=0
 const root=document.documentElement
 root.dataset.sheet=i
 ;['filmTint','filmEdge','sheetText','sheetTab'].forEach((key,j)=>root.style.setProperty('--'+key,swatches[i][j+1]))
 ;[...fan.children].forEach((btn,j)=>{btn.textContent=j===i?'✓':'';pressed(btn,i===j)})
 tab.title=swatches[i][0]+'シート（長押しで色を変更）'
 tab.setAttribute('aria-label',tab.title)
}
function showFan(open){
 fan.hidden=!open;tab.setAttribute('aria-expanded',String(open))
 if(open)fan.style.top=bar.getBoundingClientRect().bottom+6+'px'
}
swatches.forEach(([name,tint],i)=>{
 const b=document.createElement('button')
 b.style.backgroundColor=tint;b.setAttribute('aria-label',name+'シート')
 b.onclick=()=>{
 showFan(false);paintFilm(i)
 try{localStorage.setItem('vocab.sheetColor',String(i))}catch{}
 if(!reduced())film.animate([{opacity:.2,translate:'-22px 0'},{}],{duration:240})
 sound('slideSheet')
 }
 fan.append(b)
})
let initialColor=0
try{initialColor=Number(localStorage.getItem('vocab.sheetColor'))}catch{}
paintFilm(initialColor)
let hold,suppress=false
tab.style.cssText='touch-action:none;-webkit-touch-callout:none;user-select:none'
tab.addEventListener('pointerdown',e=>{
 suppress=false
 if(!dlg.hidden||!e.isPrimary)return
 clearTimeout(hold)
 hold=setTimeout(()=>{suppress=true;showFan(true)},480)
})
for(const event of ['pointerup','pointercancel','blur'])window.addEventListener(event,()=>clearTimeout(hold),true)
tab.addEventListener('contextmenu',e=>{if(dlg.hidden)e.preventDefault()})
tab.addEventListener('click',e=>{if(suppress){suppress=false;e.stopImmediatePropagation()}},true)
tab.addEventListener('keydown',e=>{if(e.key==='ArrowDown'&&dlg.hidden){e.preventDefault();showFan(true);fan.firstChild.focus()}})
document.addEventListener('pointerdown',e=>{if(!fan.contains(e.target))showFan(false)},true)
document.addEventListener('keydown',e=>{if(e.key==='Escape')showFan(false)})
const measure=document.createElement('canvas').getContext('2d')
function fitColumns(){
 if(main.hidden)return
 const changes=[]
 for(const {rows} of layouts)for(const row of rows){
 if(!row.offsetWidth||row.querySelector(".answer"))continue
 for(const cell of [row.querySelector('small'),row.querySelector('b')]){
 const small=cell.tagName==='SMALL',css=getComputedStyle(cell)
 const base=parseFloat(getComputedStyle(row).fontSize)*(small?posRatio:1)
 measure.font=css.fontWeight+' '+base+'px '+css.fontFamily
 const room=cell.clientWidth-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight)-1
 const words=cell.textContent.trim().split(/\s+/)
 let factor=1
 if(small)factor=Math.min(1,room/Math.max(1,measure.measureText(cell.textContent).width))
 else{
 const width=t=>measure.measureText(t).width
 const full=width(words.join(' '))
 if(full>room){
 if(full*.90<=room)factor=.90
 else if(words.some(w=>width(w)>room)||words.length>=3&&width(words.slice(0,2).join(' '))>room)factor=.90
 }
 }
 changes.push([cell,factor<1?Math.max(small?9:11,Math.floor(base*factor*10)/10)+'px':''])
 }
 }
 for(const [cell,size] of changes)if(cell.style.fontSize!==size)cell.style.fontSize=size
}
const sampleRow=layouts[0].rows[0]
const posRatio=parseFloat(getComputedStyle(sampleRow.querySelector('small')).fontSize)/parseFloat(getComputedStyle(sampleRow).fontSize)
fitColumns()
new ResizeObserver(()=>{fitColumns();positionPanel();draw()}).observe(paper)
document.fonts.ready.then(fitColumns)

ja=prefs.ja??true;activity=prefs.activity||0
loadSession()
notify=(id,v)=>{

 
 sync()
}
modes.forEach((b,i)=>b.onclick=()=>{
 if(writing)finishWriting()
 if(!dlg.hidden&&!table){stopVoice();ringJP=!!i;render();toolbar();persist();return}
 stopVoice();setErase(false);ja=!i;reply.hidden=true
 main.classList.toggle('jp',!!i)
 modes.forEach((btn,k)=>pressed(btn,k===i))
 if(dlg.hidden&&!film.hidden)reset(true)
 if(!dlg.hidden){
 if(table&&activity===0)laid.forEach(o=>o.back=false)
 
 if(table&&activity===2&&pairs)pairs.flipped=false
 render()
 }
 toolbar();persist()
})
main.classList.toggle('jp',!ja);modes.forEach((btn,k)=>pressed(btn,k===+!ja))
if(prefs.mixed&&prefs.order?.length===words.length)arrange(true,prefs.order)
filterSheet();toolbar()
window.addEventListener('pagehide',persist)
document.addEventListener('visibilitychange',()=>{if(document.hidden)persist()})
document.addEventListener('pointerup',()=>queueMicrotask(persist))
document.addEventListener('click',()=>queueMicrotask(()=>{toolbar();persist()}))
new ResizeObserver(()=>{if(!dlg.hidden&&(board.clientWidth!==W||board.clientHeight!==H)){W=board.clientWidth;H=board.clientHeight;render()}}).observe(board)

})()

}
run().catch(err=>{console.error(err);document.querySelector('main').hidden=true;const l=document.querySelector('#loading');l.hidden=false;l.textContent='教材を開けません。公開状態、リンク、通信環境をご確認ください。'})
