const jaDots=t=>t.replace(/[.．・](?:[ 　]*[.．・]){2}|⋯/g,'…')
async function run(){
const id=new URL(location.href).searchParams.get('id')
let deck
if(id==='demo')deck=await (await fetch('sample.json')).json()
else if(id==='preview')deck=JSON.parse(sessionStorage.preview)
else {const {db,getDoc,doc}=await import('./cloud.js');deck=(await getDoc(doc(db,'decks',id))).data();if(!deck?.published)throw Error()}
const rowsData=deck.rows.map(v=>Array.isArray(v)?v:JSON.parse(v))
if(!rowsData.length||rowsData.length>200||rowsData.some(r=>r.length!==5||!r.every(x=>typeof x==='string'&&x.length<=200)))throw Error()
document.title=deck.title
document.querySelector('h1').firstChild.textContent=deck.title+' '
const colors=deck.palette
if(Array.isArray(colors)&&colors.length&&colors.length<=4&&colors.every(v=>typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v))){
 const h=document.querySelector('h1'),stops=colors.length===4?[0,16,32,76,100]:colors.length===3?[0,22,72,100]:[0,35,100]
 h.style.background=colors.length===1?colors[0]:'linear-gradient(45deg,'+colors.map((v,i)=>v+' '+stops[i]+'% '+stops[i+1]+'%').join(',')+')'
 h.style.textShadow=h.querySelector('i').style.textShadow='0 1px 4px #16343f99'
}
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
panel.innerHTML='<div id="switch" role="group" aria-label="隠す言語"><button aria-label="英語を隠す" title="英語を隠す" aria-pressed="true">EN</button><button aria-label="日本語を隠す" title="日本語を隠す" aria-pressed="false">JP</button></div><button id="mix" aria-label="シャッフル" title="シャッフル"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5h2c6 0 7 14 14 14h2m-3-3 3 3-3 3M3 19h2c2 0 3-1 5-4m4-6c2-3 3-4 5-4h2m-3-3 3 3-3 3"/></svg><span>シャッフル</span></button><button id="original" hidden aria-label="元の順に戻す" title="元の順に戻す">↶</button><output id="score" aria-label="覚えた数"></output>'
panel.insertAdjacentHTML('beforeend','<div id="tools"><button id="pen" hidden>赤シート</button><button id="grade" hidden>判定</button><button id="next" hidden>次へ ›</button><div id="reply" role="status" hidden></div></div>')
const narrow=matchMedia('(max-width:720px)')
function positionPanel(){
if(narrow.matches){main.after(panel);panel.style.top=''}
else{const col=paper.lastElementChild;col.append(panel);const row=Array.from(col.querySelectorAll('.row,.judgebar')).at(-1);panel.style.top=(row?row.offsetTop+row.offsetHeight+22:10)+'px'}
}
positionPanel();window.addEventListener('resize',positionPanel)
function score(){$('#score').textContent=known.length+' / '+words.length}
score()
paper.onchange=saveChecks
function saveChecks(){
known=[];paper.querySelectorAll('input[data-id]').forEach((c,i)=>{copy.querySelectorAll('input[data-id]')[i].checked=c.checked;if(c.checked)known.push(+c.dataset.id)})
score();try{localStorage[key+'known']=JSON.stringify(known)}catch{}
}
let x,y,w,h,start
const limit=(n,a,b)=>Math.max(a,Math.min(n,b))
function draw(){
if(main.hidden)return
let W=main.clientWidth,H=main.clientHeight
w=limit(w,80,W);h=limit(h,34,H);x=limit(x,0,W-w);y=limit(y,0,H-h)
const unit=paper.querySelector('.row').getBoundingClientRect().height
film.classList.toggle('shortSheet',h<=unit*2.35)
film.classList.toggle('edgeRight',x+w+46>W)
film.classList.toggle('edgeTop',y+main.getBoundingClientRect().top<46)
Object.assign(film.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'})
copy.style.clipPath='inset('+y+'px '+(W-x-w)+'px '+(H-y-h)+'px '+x+'px)'
}
function reset(keep=false){
let a=(Array.from(paper.querySelectorAll(main.classList.contains('jp')?'.row span':'.row b')).find(el=>!keep||keep!==true||el.getBoundingClientRect().left>main.getBoundingClientRect().left+(x>main.clientWidth/2?main.clientWidth/2:0))||paper.querySelector(main.classList.contains('jp')?'.row span':'.row b')).getBoundingClientRect(),r=main.getBoundingClientRect(),rows=paper.querySelectorAll('.row')
let previousY=y,previousH=h
x=a.left-r.left-2;y=rows[0].getBoundingClientRect().top-r.top;w=a.width+4;h=rows[Math.min(2,split-1)].getBoundingClientRect().bottom-r.top-y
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
modes.forEach((btn,i)=>btn.onclick=()=>{
setErase(false);if(writing)finishWriting();reply.hidden=true;$('#tools').hidden=i===1;main.classList.toggle('jp',i===1)
modes.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)))
reset(true)
})
const layouts=[paper,copy].map(root=>({
  cols:Array.from(root.querySelectorAll('section')),
  rows:Array.from(root.querySelectorAll('.row')),
  heads:Array.from(root.querySelectorAll('h2'))
}))
function arrange(mixed){
  setErase(false)
  const resume=writing;if(resume)finishWriting()
  const order=words.map((_,i)=>i)
  if(mixed)for(let i=order.length-1;i>0;i--){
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
  panel.querySelector('#original').hidden=!mixed
  positionPanel()
  reset();if(resume)beginWriting(ordered().slice(0,batch))
}
$('#mix').onclick=()=>arrange(true)
$('#original').onclick=()=>arrange(false)
let writing=false,session=0,entries=[],batch=0,following=0,bars=[]
const pen=$('#pen'),grade=$('#grade'),next=$('#next'),reply=$('#reply')
const ordered=()=>Array.from(paper.querySelectorAll('.row'))
function cancel(){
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
 positionPanel();draw()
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
 reply.hidden=false;reply.textContent='赤シートを英単語に重ねてください'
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
 back.type='button';back.className='backSheet';back.textContent='赤シート'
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
 const index=following%words.length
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
panel.insertBefore(erase,$('#score'))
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
 if(ok){box.classList.add('correct');check.checked=true;saveChecks();right++}
 else reveal(row,id,f.value)
 }
 for(const bar of bars)bar.lastChild.textContent=right+' / '+entries.length+' 正解'
 reply.textContent=right+' / '+entries.length+' 正解'+(right===entries.length?'！':'　× は書き直せます')
 cancel()
}
reset();window.addEventListener('resize',draw)

;(()=>{
const symbols=[
 '<rect x="6" y="3" width="19" height="24" rx="2"/><path d="M10 8h11M10 22h8"/><rect x="3" y="11" width="18" height="8" rx="1.5" fill="#fa5268" stroke="#fa5268"/>',
 '<rect x="5" y="8" width="22" height="16" rx="2"/><path d="M8 5h16M14 14h8m-8 4h5M8 13c-8-4-8 9 0 6"/><circle cx="9" cy="16" r="1"/>',
 '<g transform="rotate(-12 9 10)"><rect x="2" y="4" width="14" height="10" rx="1.5"/><path d="M5 8h7"/></g><g transform="rotate(9 21 20)"><rect x="14" y="16" width="14" height="10" rx="1.5"/><path d="M17 20h7"/></g><path d="M20 5h7v7M10 25H3v-7"/>'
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
let table=false,ja=true,only=false,deck=[],idx=0,reverse=false,z=2,laid=[],pool=[],last=null,W,H,cw,ch,drag=null
const pressed=(b,v)=>{b.classList.toggle('active',v);b.setAttribute('aria-pressed',v)}
const sync=()=>{
 $('#counter').textContent='✓ '+known.length+' / '+words.length
 dlg.querySelectorAll('[data-check]').forEach(b=>{
 let yes=known.includes(+b.dataset.check)
 b.classList.toggle('yes',yes);b.setAttribute('aria-pressed',yes)
 b.textContent=b.classList.contains('tick')?(yes?'✓':'○'):(yes?'✓ 覚えた':'○ 覚えた')
 })
}
function toggleCard(id){
 removed=removed.filter(o=>o.id!==id);notice=""
 let c=paper.querySelector('input[data-id="'+id+'"]')
 c.checked=!c.checked;saveChecks();sync()
 if(only&&known.includes(id)){
 deck=deck.filter(v=>v!==id);laid=laid.filter(v=>v.id!==id);pool=pool.filter(v=>v!==id)
 idx=table?0:Math.max(0,idx-1);reverse=false;render()
 }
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
function card(id,ring=false){
 const el=document.createElement('div')
 el.className='tile'+(ring?' ringTile':'')
 el.tabIndex=0
 const face=(back)=>{
 const jp=back!==ja, word=words[id][Number(jp)]
 let fs=jp?(word.length>6?8.2:12):(word.length>19?7.2:word.length>12?9:12)
 return '<div class="face3 '+(back?'reverse':'')+'"><small> VOCAB　/　'+String(id+1).padStart(2,'0')+'　'+(jp?'JP':'EN')+'</small><strong lang="'+(jp?'ja':'en')+'" style="--fs:'+fs+'cqw">'+(jp?esc(word):syllables(esc(word)))+'</strong>'+(ring?'<i class="hole"></i>':'<button class="tick" aria-label="覚えた" data-check="'+id+'"></button>')+'</div>'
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
function ringView(){
 const cards=deck.filter(id=>!removed.some(o=>o.id===id))
 const undo=()=>{
 const item=removed.pop()
 if(!item)return
 if(!item.wasKnown){paper.querySelector('input[data-id="'+item.id+'"]').checked=false;saveChecks()}
 idx=item.before;notice='';render()
 }
 if(!cards.length){
 board.innerHTML='<div class="empty">すべてのカードを外しました。</div>'
 hint.textContent=notice
 control('取り消す',undo);control('もう一周',()=>{removed=[];idx=0;notice='';render()},true);return
 }

 idx=limit(idx,0,cards.length)
 const width=Math.min(W*.455,H*1.16,600),height=width*.6
 const tag=document.createElement('div');tag.id='countTag';tag.textContent=idx+' / '+cards.length+' 枚めくりました';board.append(tag)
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
 let locked=false
 function leaf(n,left){
 if(n<0||n>=cards.length)return
 const el=card(cards[n],true)

 const page=el.querySelector('.sheet3')
 const base=el.querySelector('.bundle')
 if(known.includes(cards[n]))for(const f of page.children)f.querySelector('small').append('　✓')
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
 function finish(toLeft){
 const ms=Math.max(100,Math.round(400*Math.abs(p-Number(toLeft))))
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
 tag.textContent=k>=1?'離して覚えたにする':'外側へ引くと外れます'
 }
 function detach(){
 const id=cards[n],wasKnown=known.includes(id)
 const c=paper.querySelector('input[data-id="'+id+'"]')
 c.checked=true;saveChecks()
 removed.push({id,wasKnown,before:idx})
 if(left)idx--
 notice='✓ '+words[id][0]+' を覚えた'
 tag.textContent=notice
 sync()
 side.classList.add('torn')
 page.style.transition='transform .3s cubic-bezier(.25,.05,.5,1), opacity .3s'
 page.style.transform='translate('+sign*W*.64+'px,'+slope*H*.52+'px) rotateZ('+sign*(slope*26+9)+'deg) rotateY('+(-180*Number(left))+'deg)'
 page.style.opacity='0'
 setTimeout(()=>{if(el.isConnected&&!dlg.hidden)render()},310)
 }
 return {pull,detach,threshold,update,finish,release(cancel,tap){finish(cancel?left:tap?!left:p>.5)}}
 }
 for(const v of [l,r])if(v){
 gesture(v.page,d=>d.turn=startTurn(v),(d,dx,dy)=>{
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
 d.turn.release(c,d.d<6)
 })
 v.el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();startTurn(v)?.finish(!v.left)}}
 }
 control('‹ 戻す',()=>startTurn(l)?.finish(false)).disabled=!l
 if(removed.length)control('取り消す',()=>{if(!locked)undo()})
 if(r)control('めくる ›',()=>startTurn(r)?.finish(true),true)
 else control('先頭へ',()=>{idx=0;render()},true)
 hint.textContent=(notice?notice+'　':'')+'中央へめくる ／ 外側へ斜めに引いても外せます。外したカードは暗記済みに。'
 if(removed.length)control('全て戻す',()=>{removed=[];idx=0;notice='';render()})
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
 deskReady=true
 if(!deck.length){render();return}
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
 const size=Math.min((W-16)/c,(H-76)/Math.ceil(n/c)/.59,330)
 if(size>best){best=size;cols=c}
 }
 cw=best*.915;ch=cw*.59
 const rows=Math.ceil(n/cols)
 laid.forEach((o,i)=>{
 const count=Math.min(cols,n-Math.floor(i/cols)*cols)
 o.x=(W/2+(i%cols-(count-1)/2)*best+o.jx*best*.123-cw/2)/(W-cw)
 o.y=(H/2+25+(Math.floor(i/cols)-(rows-1)/2)*best*.59+o.jy*best*.068-ch/2)/(H-ch)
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
 pile=false;topCard=null;e.classList.remove('pile');pool.shift();laid.push(o);stack()
 }
 function flip(){lift();o.back=!o.back;o.z=z++;place(o)}
 e.onkeydown=ev=>{if(ev.target===e&&ev.key==='Enter')flip()}
 gesture(e,d=>{
 d.x0=o.x;d.y0=o.y;d.r=o.r;d.pile=pile;lift();o.z=z++;place(o);e.classList.add('lift')
 },(d,dx,dy)=>{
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
 }else o.r=limit(o.r*.55+tilt()*.6,-13,13)
 place(o)
 })
 }
 function stack(){
 tag.textContent='山札　'+pool.length+' 枚'
 if(pool.length)mount(topCard={id:pool[0],x:.97,y:.93,r:2,z:1,back:false},true)
 sync()
 }
 laid.forEach(o=>mount(o,false));stack()
 control('すべて並べる',layoutAll,true);if(pool.length)control('1枚引く',deal);control('広げ直す',()=>{spread();render()})
 control('山に戻す',()=>{grid=false;zoom=1;panX=panY=0;pool=deck.slice();laid=[];render()})
 control('表に戻す',()=>{laid.forEach(o=>{o.back=false;place(o)})})
 hint.textContent='カードを動かして重ねる。タップで裏返し、机の余白をドラッグして移動。'
}
let activity=0,sorting=null,pairs=null
const picker=document.createElement('div')
picker.id='activities'
$('#prefs').prepend(picker)
;['自由','仕分け','マッチング'].forEach((name,i)=>{
 const b=document.createElement('button')
 b.textContent=name
 b.onclick=()=>{if(activity===i)return;activity=i;sorting=pairs=null;render()}
 picker.append(b)
})
function randomize(a){
 for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a
}
function checkWord(id,value){
 paper.querySelector('input[data-id="'+id+'"]').checked=value
 saveChecks();sync()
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
function fly(el,target,delay=0){
 const a=el.getBoundingClientRect(),b=target.getBoundingClientRect()
 el.style.pointerEvents='none'
 el.animate([{transform:getComputedStyle(el).transform},{transform:'translate('+(b.left+b.width/2-a.left-a.width/2)+'px,'+(b.top+b.height*.57-a.top-a.height/2)+'px) scale('+Math.min(.86,b.width*.72/a.width,b.height*.55/a.height)+') rotate(-5deg)'}],{delay,duration:330,fill:'forwards',easing:'cubic-bezier(.23,.7,.3,1)'})
}
function sortView(){
 const s=sorting??={todo:shuffled?randomize(deck.slice()):deck.slice(),history:[]}
 s.slots??=s.todo.splice(0,5).map(id=>({id,back:false}))
 if(s.lang!==ja){s.slots.forEach(o=>{if(o)o.back=false});s.lang=ja}
 const count=()=>s.todo.length+s.slots.filter(Boolean).length
 const bins=[],labels=['まだ覚えていない','あと少し','覚えた']
 let selected=null
 function refresh(i){
 const prev=bins[i]
 const b=bins[i]=tray(labels[i],s.history.filter(a=>a.bin===i).map(a=>a.id),W*(i+.035)/3,H*.59,W*.31,H*.38,['#ffc4ad','#ffe79f','#b0dfc8'][i])
 if(prev){prev.replaceChildren(...b.children);b.remove();bins[i]=prev;return}
 b.onclick=()=>{if(selected!==null)drop(selected,i)}
 }
 labels.forEach((_,i)=>refresh(i))
 const undo=control('↶ 戻す',()=>{
 if(drag||!s.history.length)return
 const last=s.history.pop(),o=s.slots[last.slot]
 if(o)s.todo.unshift(o.id)
 s.slots[last.slot]={id:last.id,back:last.back}
 checkWord(last.id,last.was);render()
 })
 undo.disabled=!s.history.length
 if(!count()){
 const retry=s.history.filter(a=>a.bin!==2).map(a=>a.id)
 const msg=document.createElement('div')
 msg.className='empty';msg.style.bottom='48%'
 msg.textContent=retry.length?'復習するカード　'+retry.length+' 枚':'全部覚えました！'
 board.append(msg)
 hint.textContent='仕分け結果を「覚えた」に反映しました'
 control(retry.length?'もう一周':'最初から',()=>{sorting=retry.length?{todo:retry,history:[]}:null;render()},true)
 return
 }
 function guide(){hint.textContent='残り '+count()+' 枚　好きなカードを山へドラッグ。タップで裏返してから山をタップしてもOK。'}
 guide()
 const total=s.slots.length,cols=W>H*1.85?total:Math.min(total,W<H*.65?2:3)
 const lines=Math.ceil(total/cols),width=Math.min(W*.91/cols,H*.49/lines/.58,360),height=width*.58
 function drop(slot,i){
 const o=s.slots[slot]
 if(!o||drag)return
 const {id,el,back}=o
 s.history.push({id,bin:i,slot,back,was:known.includes(id)})
 s.slots[slot]=s.todo.length?{id:s.todo.shift(),back:false}:null
 if(selected===slot)selected=null
 undo.disabled=false
 checkWord(id,i===2)
 el.classList.remove('chosen','practice')
 el.querySelectorAll('.tick').forEach(b=>b.hidden=true)
 el.style.zIndex=++z
 fly(el,bins[i])
 guide()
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
 const home='rotate('+[-3,1.6,-1.8,2.4,-2][slot]+'deg)'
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
 selected=slot;el.classList.add('chosen');o.back=!o.back;face()
 }
 el.onkeydown=e=>{if(e.key==='Enter')flip()}
 gesture(el,()=>{el.style.zIndex=++z;el.classList.add('lift')},(d,x,y)=>{
 const r=board.getBoundingClientRect()
 d.bin=d.y+y-r.top>H*.565?limit(Math.floor((d.x+x-r.left)*3/W),0,2):-1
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
function matchView(){
 const s=pairs??={todo:randomize(deck.slice()),done:[],batch:null}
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
 const wide=W>H*1.25,area=wide?W*.65:W,height=wide?H:H*.78,offset=(W-area)/2
 const cards=s.batch
 const pending=cards.filter(c=>!s.done.includes(c.id))
 const held=s.held??=[]
 const left=pending.filter(c=>!held.includes(c.id))
 const pile=tray('覚えた',s.done,wide?W*.831:W*.52,wide?H*.27:H*.795,wide?W*.16:W*.46,wide?H*.46:H*.19,'#b0dfc8')
 const missed=tray('まだ覚えていない',held,wide?W*.009:W*.02,wide?H*.27:H*.795,wide?W*.16:W*.46,wide?H*.46:H*.19,'#ffc4ad')
 missed.id='missed'
 if(held.length){
 const top=held.at(-1),page=missed.lastChild
 page.textContent=words[top][0]
 missed.setAttribute('role','button');missed.tabIndex=0
 missed.setAttribute('aria-label','英語と日本語を1組戻す')
 function restore(all){
 if(locked||drag)return
 const ids=held.splice(all?0:-1)
 const x=missed.offsetLeft+missed.offsetWidth/2,y=missed.offsetTop+missed.offsetHeight*.65
 render()
 cards.filter(c=>ids.includes(c.id)).forEach((c,i)=>{
 c.el.animate([{translate:(x-c.x)+'px '+(y-c.y)+'px',scale:'.7'},{translate:'0 0',scale:'1'}],{duration:320,delay:i*24,fill:'backwards',easing:'ease-out'})
 })
 }
 missed.onclick=()=>restore(false)
 missed.onkeydown=e=>{if(e.key==='Enter')restore(false)}
 control('すべて戻す',()=>restore(true))
 }
 hint.textContent=held.length?'「まだ覚えていない」の山をタップすると、英日1組ずつ机に戻せます。':'英語と日本語を重ねるか、順にタップ。正解は右へ。間違えたら両方の正しいペアを左へ。'
 if(!pending.length){
 const msg=document.createElement('div');msg.className='empty'
 Object.assign(msg.style,{left:offset+'px',width:area+'px',height:height+'px'})
 msg.textContent=s.todo.length?'全ペア正解！　残り '+s.todo.length+' 組':'全 '+s.done.length+' 組、そろいました！'
 board.append(msg)
 control(s.todo.length?'次の組へ ›':'もう一周',()=>{if(s.todo.length)s.batch=null;else pairs=null;render()},true)
 return
 }
 let cols=1,size=0
 for(let c=1;c<=cards.length;c++){
 const v=Math.min((area-12)/c,(height-12)/Math.ceil(cards.length/c)/.57,300)
 if(v>size){size=v;cols=c}
 }
 const width=size*.93,h=size*.51
 let selected=null,locked=false
 function choose(a,b){
 if(locked)return
 selected?.el.classList.remove('chosen')
 if(!b||a.side===b.side){
 selected=a===b?null:a;selected?.el.classList.add('chosen');return
 }
 selected=null
 locked=true
 const correct=a.id===b.id,target=correct?pile:missed
 const moving=correct?[a,b]:[a,b].flatMap(c=>[c,left.find(other=>other.id===c.id&&other.side!==c.side)])
 if(correct){s.done.push(a.id);checkWord(a.id,true)}
 else{
 held.push(a.id,b.id)
 for(const c of [a,b])checkWord(c.id,false)
 }
 moving.forEach((c,i)=>{
 c.el.style.zIndex=++z
 fly(c.el,target,i*80)
 })
 setTimeout(()=>{if(a.el.isConnected)render()},350+80*(moving.length-1))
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
 e.onkeydown=ev=>{if(ev.key==='Enter')choose(o,selected)}
 gesture(e,()=>{e.style.zIndex=++z;e.classList.add('lift')},(d,x,y)=>{
 if(locked)return
 d.target=left.find(b=>b!==o&&Math.abs(b.x-o.x-x)<size*.5&&Math.abs(b.y-o.y-y)<size*.285)
 e.style.transform='translate('+x+'px,'+y+'px) rotate(3deg)'
 left.forEach(b=>b.el.classList.toggle('over',b===d.target))
 },(d,cancel)=>{
 e.classList.remove('lift')
 left.forEach(b=>b.el.classList.remove('over'))
 if(!cancel&&!locked&&d.d>=6&&d.target&&d.target.side!==o.side )return choose(o,d.target)
 e.style.transform=home
 if(!cancel&&!locked&&(d.d<6||d.target))choose(o,d.d<6?selected:d.target)
 })
 })
}

function render(){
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
 if(!deck.length){board.innerHTML='<div class="empty">全'+words.length+'語、覚えました！</div>';hint.textContent='';control('全語で復習',()=>{only=false;restart()})}
 else if(table&&activity===1)sortView()
 else if(table&&activity===2)matchView()
 else if(table)tableView()
 else ringView()
 sync()
}
function restart(mix=false){
 sorting=pairs=null
 removed=[];notice=""
 deck=words.map((_,i)=>i).filter(i=>!only||!known.includes(i))
 if(mix)for(let i=deck.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
 deskReady=false;idx=0;reverse=false;if(table)layoutAll();else{spread();render()}
}
let deskReady=false
const frontLanguage=[true,false]
function setMode(isTable){if(!isTable)sorting=pairs=null;table=isTable;ja=frontLanguage[+isTable]}
$('#ringTab').onclick=()=>{setMode(false);if(only)restart();else render()}
$('#tableTab').onclick=()=>{if(!table){setMode(true);if(!deskReady)layoutAll();else render()}}
function language(v){if(ja===v)return;ja=v;frontLanguage[+table]=v;idx=0;laid.forEach(o=>o.back=false);render()}
$('#jSide').onclick=()=>language(true)
$('#eSide').onclick=()=>language(false)
$('#filterBtn').onclick=()=>{only=!only;restart()}
$('#orderBtn').onclick=()=>{shuffled=false;layoutAll()}
$('#randomBtn').onclick=()=>{if(table){shuffled=true;layoutAll()}else restart(true)}
let returnY=0
function closeView(){
 if(dlg.hidden)return
 sorting=pairs=null;pinching=false;drag=null;dlg.hidden=true
 document.documentElement.classList.remove('cardView')
 main.hidden=false;panel.hidden=false
 positionPanel();draw()
 window.scrollTo(0,returnY)
}
$('#closeCards').onclick=closeView
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeView()})
function openView(asTable){
 setErase(false)
 setMode(asTable)
 pinching=false
 returnY=window.scrollY
 document.activeElement?.blur()
 main.hidden=true;panel.hidden=true
 document.documentElement.classList.add('cardView')
 dlg.hidden=false
 W=board.clientWidth;H=board.clientHeight
 if(!deck.length||only)restart()
 else if(table&&!deskReady)layoutAll()
 else render()
}
topbar.children[1].onclick=()=>openView(false)
topbar.children[2].onclick=()=>openView(true)
new ResizeObserver(()=>{if(!dlg.hidden&&(board.clientWidth!==W||board.clientHeight!==H)){W=board.clientWidth;H=board.clientHeight;if(table&&grid&&laid.length)fitCards();render()}}).observe(board)
})()

}
run().catch(err=>{console.error(err);document.querySelector('main').hidden=true;const l=document.querySelector('#loading');l.hidden=false;l.textContent='教材を開けません。公開状態、リンク、通信環境をご確認ください。'})
