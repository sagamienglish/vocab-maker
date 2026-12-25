const jaDots=t=>t.replace(/[.．・](?:[ 　]*[.．・]){2}|⋯/g,'…')
const $=id=>document.getElementById(id)
document.body.insertAdjacentHTML('beforeend',`<dialog id="reader" style="width:930px;max-height:92dvh"><h2>単語表の取り込み</h2>
<p>英語・品詞（任意）・日本語が横に並ぶ表を選んでください。ファイルはこの端末で処理します。</p>
<nav><button id="pasteBtn" class="go">画像を貼り付ける</button><small>Ctrl＋V ／ ⌘＋V</small></nav>
<div id="pasteZone" contenteditable="true" role="textbox" aria-label="画像の貼り付け欄" style="border:1px dashed #7a9ca2;border-radius:10px;padding:10px;margin:12px 0;color:#506b72">ここを長押ししてペースト</div>
<img id="pastePreview" hidden alt="貼り付けた画像" style="max-width:100%;max-height:110px">
<input id="srcFile" type="file" accept="application/pdf,image/*" multiple>
<nav><select id="cols" aria-label="段組み" style="font:inherit;padding:10px"><option value="2" selected>左右２段</option><option value="0">段組みを自動判定</option><option value="1">１段（左右の表は自動分割）</option></select>
<label><input type="checkbox" checked id="grid" style="width:auto"> 罫線を検出</label><label>開始Part <input type="number" id="part" min="1" value="1" style="width:80px"></label>
<label><input type="checkbox" id="force" style="width:auto"> PDFも画像認識</label><button id="extract" class="go">読み取る</button></nav>
<p id="progress" role="status">左右２段は中央で分割します。まず１枚でお試しください。</p>
<div id="review" hidden><label id="choice" hidden><input style="width:auto" type="checkbox" id="applyColor" checked> 見出しの色を引き継ぐ <span id="palette" style="display:inline-block;width:150px;height:20px;border-radius:6px;vertical-align:middle"></span></label><details><summary>読み取り原文を確認</summary><pre id="sourceText" style="white-space:pre-wrap;max-height:180px;overflow:auto"></pre></details>
<div style="overflow:auto;max-height:38dvh"><table style="width:100%;min-width:530px"><thead><tr><th>Part</th><th>英語</th><th>品詞</th><th>日本語</th><th></th></tr></thead><tbody id="found"></tbody></table></div>
<nav><button id="addRow">＋ 行</button><button id="append">末尾に追加</button><button id="replace" class="go">単語表に反映</button></nav></div>
<button id="endRead" style="margin-top:16px">閉じる</button></dialog>
<style>#review thead th{position:sticky;top:0;background:white;z-index:2;padding:6px 0}#review details{margin-bottom:8px}#found input{margin:0;padding:8px 5px;min-width:0}#found td:nth-child(1),#found td:nth-child(3){width:11%}#found td:last-child{width:38px}#found button{padding:7px}#found input:placeholder-shown{background:#fff1da}</style>`)
const dlg=$('reader'),status=t=>$('progress').textContent=t
let candidate=null
function headerColors(canvas){
 const a=document.createElement('canvas');a.width=400
 a.height=Math.max(1,Math.min(400,Math.round(canvas.height*400/canvas.width)))
 const ctx=a.getContext('2d')
 ctx.drawImage(canvas,0,0,400,canvas.height*400/canvas.width)
 const d=ctx.getImageData(0,0,400,a.height).data
 const colored=i=>Math.max(d[i],d[i+1],d[i+2])-Math.min(d[i],d[i+1],d[i+2])>48
 let y0=-1,y1=0
 for(let y=0;y<a.height*.55;y++){
  let count=0
  for(let x=0;x<400;x++)if(colored(4*(y*400+x)))count++
  if(count>218){if(y0<0)y0=y;y1=y}
  else if(y0>=0){if(y1-y0>=6)break;y0=-1}
 }
 if(y0<0||y1-y0<6)return null
 const groups=[]
 for(let y=y0+1;y<y1;y++)for(let x=0;x<400;x++){
  const i=4*(y*400+x)
  if(!colored(i))continue
  const rgb=[d[i],d[i+1],d[i+2]]
  let g=groups.find(v=>v.rgb.every((t,k)=>Math.abs(t-rgb[k])<25))
  if(!g){g={rgb,n:0,sum:0,channels:[0,0,0]};groups.push(g)}
  g.n++;g.sum+=x;rgb.forEach((v,k)=>g.channels[k]+=v)
 }
 const ranked=groups.sort((a,b)=>b.n-a.n)
 if(!ranked.length)return null
 return ranked.filter(g=>g.n>ranked[0].n*.075).slice(0,4).sort((a,b)=>a.sum/a.n-b.sum/b.n).map(g=>'#'+g.channels.map(v=>Math.round(v/g.n).toString(16).padStart(2,'0')).join(''))
}
function splitTable(canvas){
 const cut=document.createElement('canvas');cut.width=canvas.width/2;cut.height=canvas.height
 const ctx=cut.getContext('2d')
 for(let i=0;i<2;i++){
  ctx.drawImage(canvas,-i*cut.width,0)
  const g=tableGrid(cut)
  if(!g||g.entries.filter(v=>!v.head).length<3)return 1
 }
 return 2
}

let job=0
let pasted=[]
function clearPaste(){
 if(pasted.length)URL.revokeObjectURL($('pastePreview').src);pasted=[];$('pastePreview').removeAttribute('src');$('pastePreview').hidden=true
}
function acceptImage(images){
 if(!images.length||!dlg.open||$('extract').disabled)return
 clearPaste();pasted=images;$('srcFile').value=''
 const preview=$('pastePreview')
 preview.src=URL.createObjectURL(images[0]);preview.hidden=false
 $('review').hidden=true
 status('画像を'+images.length+'枚貼り付けました。段組みを選んで「読み取る」を押してください。')
}
$('srcFile').onchange=()=>{clearPaste();$('review').hidden=true;status('ファイルを選択しました。')}
document.addEventListener('paste',e=>{
 if($('edit').hidden||$('extract').disabled||(!dlg.open&&document.querySelector('dialog[open]')))return
 const imgs=Array.from(e.clipboardData?.files||[]).filter(f=>f.type.startsWith('image/'))
 if(!imgs.length)return
 e.preventDefault();if(!dlg.open)dlg.showModal();acceptImage(imgs)
})
$('pasteBtn').onclick=async()=>{
 try{
 const clips=await navigator.clipboard.read()
 const images=[]
 for(const clip of clips){
 const type=clip.types.find(t=>t.startsWith('image/'))
 if(type)images.push(await clip.getType(type))
 }
 if(!images.length)return status('画像がありません。画像そのものをコピーしてください。')
 acceptImage(images)
 }catch{
 $('pasteZone').focus()
 status('下の貼り付け欄を長押しして「ペースト」を選ぶか、ファイルから選択してください。')
 }
}
$('pasteZone').onbeforeinput=e=>e.preventDefault()
$('pasteZone').oninput=e=>e.target.replaceChildren()

$('importFile').onclick=()=>dlg.showModal()
$('endRead').onclick=()=>dlg.close()
dlg.onclose=()=>{clearPaste();job++;$('found').replaceChildren();$('sourceText').textContent=$('srcFile').value='';$('review').hidden=true;status('教材ごとに読み取り結果を確認してください。')}
function row(data){
 data[3]=jaDots(data[3])
 const r=$('found').insertRow()
 for(const val of data){const i=document.createElement('input');i.value=val;i.placeholder='要確認';r.insertCell().append(i)}
 const b=document.createElement('button');b.textContent='×';b.onclick=()=>r.remove();r.insertCell().append(b)
}
$('addRow').onclick=()=>{row([$('part').value,'','-','']);$('found').lastChild.querySelector('input').focus()}
for(const id of ['replace','append'])$(id).onclick=()=>{
 const result=[]
 for(const tr of $('found').rows){
 const cells=[...tr.querySelectorAll('input')].map(i=>i.value.trim().replace(/[\t\r\n]/g,' '))
 if(!cells[1]||!cells[3]){status('英語・日本語が空欄の行を修正するか削除してください。');tr.querySelectorAll('input')[cells[1]?3:1].focus();return}
 cells[3]=jaDots(cells[3])
 result.push(cells.join('\t'))
 }
 if(!result.length)return
 const area=$('rows'),old=area.value.trimEnd()
 if(id==='replace'&&old&&!confirm('現在の入力欄を置き換えますか？'))return
 const next=[id==='append'?old:'',...result].filter(Boolean).join('\n')
 if(next.split('\n').length>200)return status('200語以下に分けてください。')
 if(candidate&&$('applyColor').checked)$('rows').dataset.palette=JSON.stringify(candidate)
 area.value=next;area.dispatchEvent(new Event('input'));dlg.close();area.focus()
}
function lines(items,width,n){
 const out=[]
 for(let col=0;col<n;col++){
 const groups=[]
 for(const item of items.filter(v=>Math.floor(v.x*n/width)===col).sort((a,b)=>a.y-b.y)){
 let g=groups.at(-1)
 if(!g||item.y-g.y>Math.max(item.h,g.h)*.62){g={y:item.y,h:item.h,items:[]};groups.push(g)}
 g.items.push(item)
 }
 for(const g of groups){
 let prev=null,line=''
 for(const v of g.items.sort((a,b)=>a.x-b.x)){
 if(prev&&v.x-prev.x-prev.w>v.h*.14)line+=' '
 line+=v.s;prev=v
 }
 if(line.trim())out.push(line.trim())
 }
 }
 return out
}
function parseLines(raw){
 let part=$('part').value||'1'
 const hasPOS=raw.filter(t=>typeof t==='string'&&/[a-z].*\s(?:動|形|名|代名|副)\s/i.test(t)).length>=2
 for(let text of raw){
 if(Array.isArray(text)){row([part,...text]);continue}
 text=text.replace(/[|｜□☐_]/g,' ').replace(/^[^a-zA-Z0-9]+/,'').replace(/\s+/g,' ').trim()
 const head=text.match(/^(?:i )?part\s*(\d+)/i)
 if(head){part=head[1];continue}
 text=text.replace(/^(?:No\.?\s*)?\d{1,3}[.)．、]?\s*/i,'').replace(/~[- ]*/g,'～')
 const typed=text.match(/^(.+?)\s+(代名詞?|名詞?|動詞?|形容詞|形|副詞?|接続詞|接|前置詞|前|助動詞|助|間投詞|感|自|他|-)\s+(.+)$/)
 if(typed&&/[a-z]/i.test(typed[1])){row([part,typed[1],typed[2],typed[3].replace(/\s+/g,'')]);continue}
 const pos=text.search(/[ぁ-ヿ一-龯々～〜「【（]|…(?=[ぁ-ヿ一-龯])|[(](?=[ぁ-ヿ一-龯.…])|e(?=スポーツ)/)
 if(pos<0){
 const m=text.match(/^([a-zA-Z].*?)\s+(n|v|adj|adv|-)\s+\S+$/i)
 if(m)row([part,m[1],m[2],''])
 continue
 }
 if(!pos||!/[a-z]/i.test(text.slice(0,pos)))continue
 let en=text.slice(0,pos).trim(),ja=text.slice(pos).replace(/\s+/g,'')
 if(hasPOS&&/^(代名|名|動|形|副)(?=.)/.test(ja)&&!/(?:^|\s)(n|v|adj|adv|-)$/i.test(en)){
 const label=ja.startsWith('代名')?'代名':ja[0]
 row([part,en,label,ja.slice(label.length)]);continue
 }
 const m=en.match(/\s+(n|v|vt|vi|adj|adv|prep|pron|conj|int|phr|aux|a|-)\.?$/i)
 if(m)en=en.slice(0,m.index).trim()
 if(en&&ja)row([part,en,m?.[1].toLowerCase()||'-',ja])
 }
}
// Detect long rules separately from the short edges of check boxes.
function tableGrid(a){
 const w=a.width,h=a.height,d=a.getContext('2d').getImageData(0,0,w,h).data
 const lum=new Uint8Array(w*h),bands=[]
 for(let y=0;y<h;y++){
  let count=0
  for(let x=0;x<w;x++){
   const i=(y*w+x)*4,l=(d[i]+2*d[i+1]+d[i+2])/4
   lum[y*w+x]=l
   if(l<222)count++
  }
  if(count>w*.59){
   if(bands.length&&y-bands.at(-1).b<3)bands.at(-1).b=y
   else bands.push({a:y,b:y})
  }
 }
 const rows=[],headers=[]
 for(let i=0;i<bands.length;i++){
  const v=bands[i],next=bands[i+1]
  if(v.b-v.a>15)headers.push({top:v.a+2,bottom:v.b-1,head:true})
  if(next&&next.a-v.b>=16&&next.a-v.b<w*.36)rows.push({top:v.b+2,bottom:next.a-1})
 }
 if(rows.length<2)return
 const edges=[],height=rows.reduce((s,r)=>s+r.bottom-r.top,0)
 for(let x=0;x<w;x++){
  let count=0
  for(const {top,bottom} of rows)for(let y=top;y<bottom;y++)if(lum[y*w+x]<219)count++
  if(count>height*.75){
   if(edges.length&&x-edges.at(-1).b<4)edges.at(-1).b=x
   else edges.push({a:x,b:x})
  }
 }
 let xs=edges.map(v=>Math.round((v.a+v.b)/2))
 if(!xs.length)return
 if(xs[0]>w*.15)xs.unshift(0)
 if(xs.at(-1)<w*.85)xs.push(w-1)
 const hasCheck=xs.length>3&&xs[1]-xs[0]<w*.16
 while(xs.length>3&&xs[1]-xs[0]<w*.16)xs.shift()
 if(xs.length<3||xs.length>4||xs[1]-xs[0]<w*.2||xs.at(-1)-xs.at(-2)<w*.17)return
 const entries=[...rows,...headers].sort((a,b)=>a.top-b.top)
 const regions=[[xs[0],xs[1]],...(xs.length===4?[[xs[1],xs[2]]]:[]),xs.slice(-2)]
 const typical=rows.map(r=>r.bottom-r.top).sort((a,b)=>a-b)[Math.floor(rows.length/2)]
 const valid=entries.filter(r=>r.head||((r.bottom-r.top)>=typical*.57&&(r.bottom-r.top)<typical*2.3&&xs.slice(1,-1).every(x=>{
 let ink=0
 for(let y=r.top;y<r.bottom;y++)if(lum[y*w+x]<220)ink++
 return ink>.65*(r.bottom-r.top)
 })))
 return {entries:valid,regions,lum,hasCheck}
}
function skipSquare(g,w,r,left,right){
 const {lum}=g,H=r.bottom-r.top
 // a closed outline near the start, separated from the spelling
 for(let x=left;x<Math.min(left+(right-left)*.24,right-6);x++){
  let y=r.top
  while(y<r.bottom&&lum[y*w+x]>195)y++
  if(y===r.bottom)continue
  let z=y
  while(z<r.bottom&&lum[z*w+x]<205)z++
  let s=z-y
  if(s<H*.22||s>H*.88||x+s>=right)continue
  for(let t=Math.floor(s*.8);t<=s*1.2;t++){
   let hit=0
   for(let j=0;j<s;j++)if(lum[(y+j)*w+x+t]<205)hit++
   if(hit<s*.75)continue
   hit=0
   for(let j=0;j<t;j++)if(lum[y*w+x+j]<205&&lum[(z-1)*w+x+j]<205)hit++
   if(hit>t*.65)return x+t+3
  }
 }
 return left
}
async function scanGrid(a,g,worker,active){
 const {entries,regions,lum}=g,w=a.width
 const values=entries.map(()=>[])
 for(let c=0;c<regions.length;c++){
  const jp=c===regions.length-1,pos=!jp&&c>0
  await worker.reinitialize(jp||pos&&g.hasCheck?'jpn':'eng')
  await worker.setParameters({tessedit_pageseg_mode:'6',preserve_interword_spaces:'0',tessedit_char_whitelist:pos?(g.hasCheck?'abcdefghijklmnopqrstuvwxyz-.名動副形代前接助自他感':'abcdefghijklmnopqrstuvwxyz-.'):''})
  for(let start=0;start<entries.length;start+=35){
   if(!active())return []
   const batch=entries.slice(start,start+35),sheet=document.createElement('canvas')
   sheet.width=800;sheet.height=batch.length*108
   const ctx=sheet.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,sheet.width,sheet.height)
   for(const [j,r] of batch.entries()){
    if(c&&r.head)continue
    const pad=g.hasCheck?3:4;let l=r.head?0:regions[c][0]+pad,b=r.head?w:regions[c][1]-pad
    if(!c&&!r.head&&!g.hasCheck)l=skipSquare(g,w,r,l,b)
    if(r.head){
     const mid=Math.floor((r.top+r.bottom)/2)
     while(l<b&&lum[mid*w+l]>160)l++
     while(b>l&&lum[mid*w+b-1]>160)b--
     l+=4;b-=4
    }
    let x1=b,x2=l,y1=r.bottom,y2=r.top
    const ink=(x,y)=>r.head?lum[y*w+x]>195:lum[y*w+x]<159
    for(let y=r.top;y<r.bottom;y++)for(let x=l;x<b;x++)if(ink(x,y)){
     x1=Math.min(x1,x);x2=Math.max(x2,x);y1=Math.min(y1,y);y2=Math.max(y2,y)
    }
    if(x2<=x1||y2<=y1)continue
    const box=document.createElement('canvas');box.width=x2-x1+1;box.height=y2-y1+1
    const cx=box.getContext('2d'),im=cx.createImageData(box.width,box.height)
    for(let y=y1;y<=y2;y++)for(let x=x1;x<=x2;x++){
     const i=((y-y1)*box.width+x-x1)*4
     im.data[i]=im.data[i+1]=im.data[i+2]=!g.hasCheck?(c||r.head?(ink(x,y)?0:255):Math.max(0,Math.min(255,(lum[y*w+x]-108)*2.1))):r.head?(ink(x,y)?0:255):jp?Math.max(0,Math.min(255,(lum[y*w+x]-40)*1.22)):Math.max(0,Math.min(255,(lum[y*w+x]-65)*1.5));im.data[i+3]=255
    }
    cx.putImageData(im,0,0)
    const scale=Math.min(jp&&g.hasCheck?2.6:3,740/box.width,box.height>(r.bottom-r.top)*.72?82/box.height:44/box.height)
    ctx.drawImage(box,30,j*108+54-box.height*scale/2,box.width*scale,box.height*scale);box.width=0
   }
   const {data}=await worker.recognize(sheet,{}, {tsv:true,text:true})
   for(const line of data.tsv.split('\n')){
    const f=line.split('\t')
    if(f[0]!=='5'||!f[11]?.trim())continue
    const i=start+Math.floor((+f[7]+f[9]/2)/108)
    if(!values[i])continue
    values[i][c]=((values[i][c]||'')+(jp||pos?'':' ')+f[11]).trim()
   }
   sheet.width=0
  }
 }
 const output=[]
 for(const [i,r] of entries.entries()){
  const v=values[i],en=(v[0]||'').replace(/\s+(?:[=©®@:;]+|[(（][^a-zA-Z)]{1,6})$/u,'').replace(/([a-zA-Z])\.\.\./g,'$1 ...').replace(/^\[[J ]?\]\s*/,'').replace(/^[□☐▢|_]+\s*/,'').trim()
  if(r.head){const m=en.match(/part\s*(\d+)/i);if(m)output.push('Part '+m[1]);continue}
  const ja=(v[regions.length-1]||'').replace(/[.。]…/g,'…')
  if(!en&&!ja)continue
  output.push([en,regions.length===3?(v[1]==='代'?'代名':v[1]||'-').toLowerCase():'-',ja])
 }
 return output
}

function cleanTable(a){
 const ctx=a.getContext('2d'),w=a.width,h=a.height,im=ctx.getImageData(0,0,w,h),d=im.data
 const vert=new Uint32Array(w),dark=new Uint32Array(h)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 const i=(y*w+x)*4
 const v=Math.min(d[i],d[i+1],d[i+2])*.6+(d[i]+d[i+1]+d[i+2])*.4/3
 if(v<147)dark[y]++;if(v<216)vert[x]++
 d[i]=v
 }
 const borders=[]
 for(let x=0;x<w;x++)if(vert[x]>.38*h&&(!borders.length||x-borders.at(-1)>w*.025))borders.push(x)
 const check=borders.length===4&&borders[2]-borders[1]<w*.16?borders[0]+w*.077:0
 for(let y=0;y<h;y++){
 const header=dark[y]>w*.67&&(dark[y-5]>w*.67||dark[y+5]>w*.67)
 for(let x=0;x<w;x++){
 const i=(y*w+x)*4
 const v=header?(d[i]>165?0:255):dark[y]>.67*w||x<check||vert[x]>h*.38?255:Math.max(0,Math.min(255,(d[i]-113)*6))
 d[i]=d[i+1]=d[i+2]=v
 }
 }
 ctx.putImageData(im,0,0)
}
let maps
class CMapReaderFactory{
 async fetch({name}){
 maps??=await (await fetch('maps.json')).json()
 return {cMapData:Uint8Array.from(atob(maps[name]),c=>c.charCodeAt(0)),isCompressed:true}
 }
}
$('extract').onclick=async()=>{
 const files=pasted.length?pasted:[...$('srcFile').files];if(!files.length)return status('先にファイルを選択してください。')
 candidate=null;$('applyColor').checked=true
 const j=++job,raw=[],cols=+$('cols').value,force=$('force').checked
 let worker,label,two=false
 function layout(detected){
 const n=cols===2||detected?2:1
 if(n===2)two=true
 return n
 }
 $('extract').disabled=true;$('review').hidden=true;$('found').replaceChildren()
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 async function ocr(){
 candidate??=headerColors(canvas)
 const n=layout(splitTable(canvas)===2)
 const base=new URL('.',location.href).href
 if(!worker){
 const T=(await import('./tesseract.esm.min.js')).default
 worker=await T.createWorker(['eng','jpn'],1,{workerPath:base+'worker.min.js',corePath:base,langPath:base,workerBlobURL:false,logger:m=>{if(j===job&&m.status==='recognizing text')status(label+'　文字認識 '+Math.round(m.progress*100)+'%')}})
 await worker.setParameters({tessedit_pageseg_mode:'6',preserve_interword_spaces:'1'})
 }
 for(let k=0;k<n&&j===job;k++){
 const a=document.createElement('canvas');a.width=canvas.width/n;a.height=canvas.height
 a.getContext('2d').drawImage(canvas,-k*a.width,0)
 const grid=$('grid').checked&&tableGrid(a)
 if(grid){
 const extracted=await scanGrid(a,grid,worker,()=>j===job)
 if(extracted.some(Array.isArray)){raw.push(...extracted);a.width=0;continue}
 }
 if($('grid').checked){await worker.reinitialize(['eng','jpn']);await worker.setParameters({tessedit_pageseg_mode:'6',tessedit_char_whitelist:''})}
 cleanTable(a)
 const {data}=await worker.recognize(a)
 raw.push(...data.text.split('\n').filter(Boolean));a.width=0
 }
 }
 try{
 for(const [i,file] of files.entries()){
 if(j!==job)return
 label=(i+1)+'/'+files.length+' 件　読み取り中…';status(label)
 if(file.type==='application/pdf'||/\.pdf$/i.test(file.name)){
 const pdf=await import('./pdf.min.js')
 pdf.GlobalWorkerOptions.workerSrc=new URL('pdf.worker.min.js',location.href).href
 const d=await pdf.getDocument({CMapReaderFactory,useWorkerFetch:false,data:await file.arrayBuffer(),isEvalSupported:false,useSystemFonts:true}).promise
 try{
 for(let p=1;p<=d.numPages&&j===job;p++){
 const page=await d.getPage(p),v=page.getViewport({scale:1})
 status(label+'　'+p+'/'+d.numPages+'ページ')
 const items=(await page.getTextContent()).items.filter(i=>i.str?.trim()).map(i=>{
 const t=pdf.Util.transform(v.transform,i.transform)
 return {s:i.str,x:t[4],y:t[5],h:i.height||10,w:i.width}
 })
 if(!force&&items.some(i=>/[ぁ-ヿ一-龯]/.test(i.s))){
 const headings=items.filter(t=>/^part(?:\s*\d+)?$/i.test(t.s.trim()))
 const both=headings.some(t=>t.x<v.width*.45)&&headings.some(t=>t.x>=v.width*.48)
 const left=items.filter(t=>t.x<v.width*.3&&/[□◇☐]/.test(t.s))
 const right=items.filter(t=>t.x>=v.width*.48&&/[□◇☐]/.test(t.s))
 const matched=left.filter(t=>right.some(u=>Math.abs(t.y-u.y)<Math.max(t.h,u.h)*.65)).length
 raw.push(...lines(items,v.width,layout(both||matched>=3)))
 if(!candidate&&p===1)try{
 const vp=page.getViewport({scale:800/v.width})
 canvas.width=800;canvas.height=Math.min(1600,vp.height)
 await page.render({canvasContext:ctx,viewport:vp}).promise
 candidate=headerColors(canvas)
 }catch{ /* Keep extracted text if the PDF cannot render. */ }
 }
 else{
 const vp=page.getViewport({scale:2600/Math.max(v.width,v.height)})
 canvas.width=vp.width;canvas.height=vp.height
 await page.render({canvasContext:ctx,viewport:vp}).promise
 await ocr()
 }
 page.cleanup()
 }
 }finally{await d.destroy()}
 }else{
 const img=await createImageBitmap(file),s=Math.min(2,2600/Math.max(img.width,img.height))
 canvas.width=img.width*s;canvas.height=img.height*s;ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);img.close()
 await ocr()
 }
 }
 if(j!==job)return
 $('choice').hidden=!candidate
 if(candidate)$('palette').style.background=candidate.length===1?candidate[0]:'linear-gradient(45deg,'+candidate.join(',')+')'
 $('sourceText').textContent=raw.join('\n');parseLines(raw);$('review').hidden=false
 if(two&&cols===1)$('cols').value='2'
 status((two?'左右２段 ／ ':'')+(raw.some(Array.isArray)?'罫線で分割 ／ ':'')+$('found').rows.length+' 語の候補を抽出しました。原文と照合してください。')
 }catch(e){console.error(e);if(j===job)status('読み取れませんでした。パスワードなしのPDFまたはPNG・JPEGを１枚ずつお試しください。')}
 finally{canvas.width=0;worker?.terminate();$('extract').disabled=false}
}
