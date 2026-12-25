const $=id=>document.getElementById(id)
document.body.insertAdjacentHTML('beforeend',`<dialog id="reader" style="width:930px;max-height:92dvh"><h2>単語表の取り込み</h2>
<p>英語・品詞（任意）・日本語が横に並ぶ表を選んでください。ファイルはこの端末で処理します。</p>
<input id="srcFile" type="file" accept="application/pdf,image/*" multiple>
<nav><select id="cols" aria-label="段組み" style="font:inherit;padding:10px"><option value="1">１段</option><option value="2">左右２段</option></select>
<label>開始Part <input type="number" id="part" min="1" value="1" style="width:80px"></label>
<label><input type="checkbox" id="force" style="width:auto"> PDFも画像認識</label><button id="extract" class="go">読み取る</button></nav>
<p id="progress" role="status">左右２段は中央で分割します。まず１枚でお試しください。</p>
<div id="review" hidden><details><summary>読み取り原文を確認</summary><pre id="sourceText" style="white-space:pre-wrap;max-height:180px;overflow:auto"></pre></details>
<div style="overflow:auto;max-height:38dvh"><table style="width:100%;min-width:530px"><thead><tr><th>Part</th><th>英語</th><th>品詞</th><th>日本語</th><th></th></tr></thead><tbody id="found"></tbody></table></div>
<nav><button id="addRow">＋ 行</button><button id="append">末尾に追加</button><button id="replace" class="go">単語表に反映</button></nav></div>
<button id="endRead" style="margin-top:16px">閉じる</button></dialog>
<style>#found input{margin:0;padding:8px 5px;min-width:0}#found td:nth-child(1),#found td:nth-child(3){width:11%}#found td:last-child{width:38px}#found button{padding:7px}#found input:placeholder-shown{background:#fff1da}</style>`)
const dlg=$('reader'),status=t=>$('progress').textContent=t
let job=0
$('importFile').onclick=()=>dlg.showModal()
$('endRead').onclick=()=>dlg.close()
dlg.onclose=()=>{job++;$('found').replaceChildren();$('sourceText').textContent=$('srcFile').value='';$('review').hidden=true;status('教材ごとに読み取り結果を確認してください。')}
function row(data){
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
 result.push(cells.join('\t'))
 }
 if(!result.length)return
 const area=$('rows'),old=area.value.trimEnd()
 if(id==='replace'&&old&&!confirm('現在の入力欄を置き換えますか？'))return
 const next=[id==='append'?old:'',...result].filter(Boolean).join('\n')
 if(next.split('\n').length>200)return status('200語以下に分けてください。')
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
 for(let text of raw){
 text=text.replace(/[|｜□☐_]/g,' ').replace(/^[^a-zA-Z0-9]+/,'').replace(/\s+/g,' ').trim()
 const head=text.match(/^(?:i )?part\s*(\d+)/i)
 if(head){part=head[1];continue}
 text=text.replace(/^(?:No\.?\s*)?\d{1,3}[.)．、]?\s*/i,'').replace(/~[- ]*/g,'～')
 const pos=text.search(/[ぁ-ヿ一-龯々～〜「【（]|…(?=[ぁ-ヿ一-龯])|[(](?=[ぁ-ヿ一-龯.…])|e(?=スポーツ)/)
 if(pos<0){
 const m=text.match(/^([a-zA-Z].*?)\s+(n|v|adj|adv|-)\s+\S+$/i)
 if(m)row([part,m[1],m[2],''])
 continue
 }
 if(!pos||!/[a-z]/i.test(text.slice(0,pos)))continue
 let en=text.slice(0,pos).trim(),ja=text.slice(pos).replace(/\s+/g,'')
 const m=en.match(/\s+(n|v|vt|vi|adj|adv|prep|pron|conj|int|phr|aux|a|-)\.?$/i)
 if(m)en=en.slice(0,m.index).trim()
 if(en&&ja)row([part,en,m?.[1].toLowerCase()||'-',ja])
 }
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
 const files=[...$('srcFile').files];if(!files.length)return status('先にファイルを選択してください。')
 const j=++job,raw=[],n=+$('cols').value,force=$('force').checked
 let worker,label
 $('extract').disabled=true;$('review').hidden=true;$('found').replaceChildren()
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 async function ocr(){
 const base=new URL('.',location.href).href
 if(!worker){
 const T=(await import('./tesseract.esm.min.js')).default
 worker=await T.createWorker(['eng','jpn'],1,{workerPath:base+'worker.min.js',corePath:base,langPath:base,workerBlobURL:false,logger:m=>{if(j===job&&m.status==='recognizing text')status(label+'　文字認識 '+Math.round(m.progress*100)+'%')}})
 await worker.setParameters({tessedit_pageseg_mode:'6',preserve_interword_spaces:'1'})
 }
 for(let k=0;k<n&&j===job;k++){
 const a=document.createElement('canvas');a.width=canvas.width/n;a.height=canvas.height
 a.getContext('2d').drawImage(canvas,-k*a.width,0)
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
 if(!force&&items.some(i=>/[ぁ-ヿ一-龯]/.test(i.s)))raw.push(...lines(items,v.width,n))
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
 $('sourceText').textContent=raw.join('\n');parseLines(raw);$('review').hidden=false
 status($('found').rows.length+' 語の候補を抽出しました。原文と照合してください。')
 }catch(e){console.error(e);if(j===job)status('読み取れませんでした。パスワードなしのPDFまたはPNG・JPEGを１枚ずつお試しください。')}
 finally{canvas.width=0;worker?.terminate();$('extract').disabled=false}
}
