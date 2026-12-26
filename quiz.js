window.beginTest=({bank,storeKey,leave,muted,toggle})=>{
const totalCount=Math.min(20,bank.length),half=Math.ceil(totalCount/2)
document.querySelector('#den').textContent=' / '+totalCount
if(totalCount<20)document.querySelector("main").style.minHeight="94dvh"
if(totalCount===1){document.querySelector('section').style.gridTemplateColumns='1fr';document.querySelector('section article:last-child').hidden=true}
const $=s=>document.querySelector(s),go=$('#go'),msg=$('#status'),dialog=$('#confirmBox')
let rows,start,clock,ctx,phase,sound=true
function prepare(){
 phase='ready'
 $('main').classList.add('ready');$('section').inert=true
 $('#flower')?.remove()
 const pool=bank.slice()
 for(let i=pool.length-1;i;i--){let j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}
 document.querySelectorAll('section article').forEach(a=>a.replaceChildren())
 rows=pool.slice(0,20).map(([en,ja,alts],i)=>{
 const n=en.split(' ').length,l=document.createElement('label')
 l.innerHTML='<b>'+(i+1)+'</b><span></span><div><input readonly autocomplete="off" autocapitalize="none" spellcheck="false" autocorrect="off" enterkeyhint="next"></div>'
 document.querySelectorAll('section article')[i<half?0:1].append(l)
 l.querySelector('span').textContent=ja+(n>1?' ['+n+'語]':'')
 const f=l.querySelector('input')
 f.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();if(i<rows.length-1)rows[i+1].f.focus();else f.blur()}}
 const ink=document.createElement('strong')
 ink.className='ink';ink.setAttribute('aria-hidden','true');f.after(ink)
 const adjust=()=>{
 const x=f.selectionStart,y=f.selectionEnd
 const lower=f.value.toLowerCase()
 const value=/^[A-Z]/.test(en)?lower.replace(/^(\s*)([a-z])/,(_,a,b)=>a+b.toUpperCase()):lower
 ink.textContent=value
 if(value!==f.value){f.value=value;f.setSelectionRange(x,y)}
 }
 f.oninput=e=>{if(!e.isComposing)adjust()}
 f.oncompositionend=adjust
 f.onblur=()=>{adjust();f.parentElement.classList.toggle('written',!!f.value);if(f.value)fit(ink)}
 f.onfocus=()=>f.parentElement.classList.remove('written')
 return {en,f,alts}
 })
 $('time').textContent='00:00';$('em').textContent='　';msg.textContent='';go.textContent='スタート'
}
function tick(){const t=Math.floor((performance.now()-start)/1000);$('time').textContent=[Math.floor(t/60),t%60].map(x=>String(x).padStart(2,'0')).join(':')}
function unlock(){try{ctx??=new AudioContext();ctx.resume()}catch{}}
$('#audio').onclick=()=>{sound=!sound;toggle(sound);$('#audio').setAttribute('aria-pressed',sound);$('#wave').setAttribute('d',sound?'M15 8Q19 12 15 16M18 5Q25 12 18 19':'M16 9L22 15M16 15L22 9');if(sound)unlock();else ctx?.suspend()}
if(muted)$('#audio').click()
function pen(ok){
 if(!sound||!ctx)return
 const t=ctx.currentTime,d=ok?.33:.16,b=ctx.createBuffer(1,Math.floor(ctx.sampleRate*d),ctx.sampleRate),a=b.getChannelData(0)
 for(let i=0;i<a.length;i++)a[i]=(Math.random()-.5)*Math.sin(Math.PI*i/a.length)*(.13+.06*Math.cos(i/a.length*11))
 const s=ctx.createBufferSource(),filter=ctx.createBiquadFilter();filter.type='bandpass';filter.frequency.setValueAtTime(3200,t);filter.frequency.linearRampToValueAtTime(1350,t+d);s.buffer=b;s.connect(filter).connect(ctx.destination);s.start()
}
const norm=s=>s.normalize('NFKC').replace(/[’‘]/g,"'").replace(/[‐‑–−]/g,'-').replace(/[()…]|\.{2,}/g,' ').trim().toLowerCase().replace(/\s+/g,' ')
async function grade(){
 phase='grading';clearInterval(clock);tick();go.disabled=true
 rows.forEach(r=>{r.f.blur();r.f.readOnly=true})
 let score=0,i=0
 for(const {en,f,alts} of rows){
 const ok=!!norm(f.value)&&[en,...alts].some(a=>norm(a)===norm(f.value))

 if(ok)score++
 const box=f.parentElement
 if(!ok)correction(box,f.value,en)
 const p=ok?'M74 40 C38 60 1 39 41 11 C84 -16 104 20 64 50':'M17 -9 L83 59 M83 -9 L17 59'
 box.insertAdjacentHTML('beforeend','<svg viewBox="0 0 100 50" style="transform:rotate('+(Math.random()*14-7)+'deg)"><path pathLength="1" d="'+p+'"/></svg>')
 if(box.getBoundingClientRect().bottom>innerHeight||box.getBoundingClientRect().top<35)box.scrollIntoView({block:'center',behavior:'smooth'})
 if(!ok)box.querySelector('path').style.strokeWidth=11
 pen(ok);await new Promise(r=>setTimeout(r,470))
 }
 $('em').textContent=score;msg.textContent=comment(Math.floor(score*20/totalCount));if(score===totalCount)flower()
 save(score);$('#historyBtn').disabled=false;go.disabled=false;delete go.dataset.grade;go.textContent='新しいテスト';phase='done';go.scrollIntoView({block:'nearest',behavior:'smooth'})
}
go.onclick=()=>{
 if(sound)unlock()
 if(phase==='done'){prepare();window.scrollTo(0,0);return}
 if(phase==='ready'){phase='writing';start=performance.now();clock=setInterval(tick,200);rows.forEach(r=>r.f.readOnly=false);$('main').classList.remove('ready');$('section').inert=false;$('#historyBtn').disabled=true;go.dataset.grade='';go.textContent='答え合わせ';rows[0].f.focus();return}
 const count=rows.filter(r=>!r.f.value.trim()).length
 if(count){$('#confirmBox p').textContent='未解答が'+count+'問あります。このまま採点しますか？';dialog.showModal()}else grade()
}
$('#back').onclick=()=>dialog.close()
$('#yes').onclick=()=>{dialog.close();grade()}
prepare()
function comment(n){
 if(n===20)return 'Perfect!'
 if(n<8)return "Don't give up!"
 const choices=n>=18?['Excellent!','Almost perfect!','Fantastic!','Outstanding!']:
 n>=15?['Great work!','Well done!','Great job!','Very good!']:
 n>=12?['Nice work!','Good job!','Looking good!','Keep it up!']:
 ['Keep going!','Step by step!','You can do it!',"You've got this!"]
 return choices[Math.floor(Math.random()*choices.length)]
}
$('#learn').onclick=()=>{
 if((phase==='writing'||phase==='grading')&&!confirm('学習に戻りますか？ 途中の解答は保存されません。'))return
 leave()
}
function flower(){
 let d='M49 75 C8 76 17 19 56 25 C95 28 77 87 39 79'
 for(let i=0;i<=360;i++){
 const a=Math.PI*i/180+1.96,r=39-6*Math.cos(a*12)
 d+=' L'+(50+r*Math.cos(a))+' '+(50+r*Math.sin(a))
 }
 $('#score').insertAdjacentHTML('beforeend','<svg id="flower" viewBox="0 0 100 100"><path pathLength="1" d="'+d+'"/></svg>')
 pen(true)
}
function changed(a,b){
 const m=a.length,n=b.length,D=Array.from({length:m+1},(_,i)=>Array.from({length:n+1},(_,j)=>i+j))
 for(let i=1;i<=m;i++)for(let j=1;j<=n;j++)D[i][j]=Math.min(D[i-1][j]+1,D[i][j-1]+1,D[i-1][j-1]+Number(a[i-1]!==b[j-1]))
 const marks=new Set()
 if(!m||D[m][n]>=Math.max(m,n))return marks
 for(let i=m,j=n;i||j;){
 if(i&&j&&a[i-1]===b[j-1]){i--;j--}
 else if(i&&j&&D[i][j]===1+D[i-1][j-1]){marks.add(--j);i--}
 else if(j&&D[i][j]===1+D[i][j-1])marks.add(--j)
 else{marks.add(Math.min(n-1,j));i--}
 }
 return marks
}
function fit(e){
 e.style.fontSize='18px'
 if(e.scrollWidth>e.clientWidth)e.style.fontSize=Math.max(9,17*e.clientWidth/e.scrollWidth)+'px'
}
function correction(box,value,en){
 box.classList.add('wrong')
 const old=document.createElement('i'),key=document.createElement('small')
 old.textContent=value.trim()||'—'
 const marks=changed(norm(value).slice(0,80),norm(en))
 for(let i=0;i<en.length;i++){
 const c=marks.has(i)?document.createElement('u'):document.createTextNode('')
 c.textContent=en[i];key.append(c)
 }
 box.append(old,key);fit(old);fit(key)
}
window.addEventListener('resize',()=>document.querySelectorAll('.wrong i,.wrong small,.written .ink').forEach(fit))

let log=[]
try{log=JSON.parse(localStorage.getItem(storeKey)||'[]')}catch{}
function save(score){
 log.unshift({date:new Date().toLocaleString('ja-JP',{year:'numeric',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}),score,time:$('time').textContent,answers:rows.map(({en,f,alts})=>[en,f.value,!!norm(f.value)&&[en,...alts].some(a=>norm(a)===norm(f.value))])})
 try{localStorage.setItem(storeKey,JSON.stringify(log))}catch{alert('端末に履歴を保存できませんでした。')}
}
$('#historyBtn').onclick=()=>{
 const list=$('#records')
 list.textContent=log.length?'':'まだテストの記録はありません。'
 for(const r of log){
 const item=document.createElement('details'),summary=document.createElement('summary')
 const points=document.createElement('strong'),total=document.createElement('small'),duration=document.createElement('small')
 points.textContent=r.score;total.textContent=' / '+r.answers.length;points.append(total)
 duration.textContent='所要 '+r.time
 summary.append(r.date.replace(/(\d{1,2}:\d{2}):\d{2}$/, '$1'),duration,points);item.append(summary)
 r.answers.forEach(([en,a,ok],i)=>{
 const p=document.createElement('p')
 p.textContent=(i+1)+'　'+(ok?'○ '+en:'× '+(a||'未記入')+' → '+en);item.append(p)
 })
 list.append(item)
 }
 $('#historyBox').showModal()
}
$('#closeLog').onclick=()=>$('#historyBox').close()

return ()=>$("#learn").click()
}
