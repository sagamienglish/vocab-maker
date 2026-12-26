import {groups,classify} from './parts.js?v=17'
const jaDots=t=>t.replace(/[.．・](?:[ 　]*[.．・]){2}|⋯/g,'…')
import {app,db,doc} from './cloud.js'
import {getDocsFromServer,limit,getAuth,GoogleAuthProvider,onAuthStateChanged,signInWithPopup,signOut,collection,setDoc,addDoc,updateDoc,deleteDoc,query,where,onSnapshot,serverTimestamp,qr} from './lib.min.js'
const $=id=>document.getElementById(id),auth=getAuth(app),decks=collection(db,'decks'),people=collection(db,'teachers')
let user,current,stop=[],stopList,allowed=false
const message=t=>$('msg').textContent=t
function fail(e){console.error(e);message(e.code?'操作できませんでした。通信・アカウント・アクセス権を確認してください（'+e.code+'）':e.message)}
function bind(b,f){b.onclick=async()=>{message('');b.disabled=true;try{await f()}catch(e){fail(e)}finally{b.disabled=false}}}
function action(parent,label,f){const b=document.createElement('button');b.textContent=label;bind(b,f);parent.append(b)}
function card(parent,label,sub){
 const a=document.createElement('article'),d=document.createElement('div'),b=document.createElement('strong')
 b.textContent=label;d.append(b,sub);a.append(d);parent.append(a);return a
}
bind($('login'),()=>{let provider=new GoogleAuthProvider();provider.setCustomParameters({prompt:'select_account'});return signInWithPopup(auth,provider)})
bind($('out'),()=>signOut(auth))
bind($('request'),()=>setDoc(doc(people,user.uid),{email:user.email,name:user.displayName||'',status:'pending',createdAt:serverTimestamp()}))
const labels={pending:'承認待ち',approved:'承認済み',denied:'却下',revoked:'利用停止'}
// Store the grade in a reserved title prefix, compatible with existing deck rules.
function splitTitle(title){
 const match=/^【([中高][１２３])】 /.exec(title)
 return {grade:match?.[1]||'',title:title.slice(match?.[0].length||0)}
}
const names=new Map(),dates=new Map()
const japanTime=new Intl.DateTimeFormat('ja-JP',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
function showOwner(el){
 el.textContent=el.dataset.owner===user.uid?'自分':names.get(el.dataset.owner)||($('admin').hidden?'他の教員':'氏名未登録')
}
// Web snapshots omit createTime. Request only the document metadata and owner ID.
async function showDate(el,id){
 const account=user
 el.textContent='作成日時を取得中…'
 if(!dates.has(id)){
 const url='https://firestore.googleapis.com/v1/projects/'+app.options.projectId+'/databases/(default)/documents/decks/'+encodeURIComponent(id)+'?mask.fieldPaths=ownerId'
 dates.set(id,account.getIdToken().then(token=>fetch(url,{headers:{Authorization:'Bearer '+token},cache:'no-store'}))
 .then(r=>{if(!r.ok)throw Error();return r.json()}).then(d=>japanTime.format(new Date(d.createTime))))
 }
 try{el.textContent='作成 '+await dates.get(id)}
 catch{if(account===user)dates.delete(id);el.textContent='作成日時を取得できません'}
}
function manage(s){
 names.clear()
 for(const row of s.docs)names.set(row.id,String(row.data().name||'').trim())
 $('items').querySelectorAll('[data-owner]').forEach(showOwner)
 $('people').replaceChildren()
 if(!s.size)$('people').textContent='利用者はいません。'
 for(const row of s.docs){
 const v=row.data(),a=card($('people'),v.email,v.name+' ／ '+labels[v.status])
 for(const status of (v.status==='approved'?['revoked']:v.status==='pending'?['approved','denied','revoked']:['approved'])){
 const name=status==='approved'?'承認':labels[status]
 action(a,name,()=>{if(confirm(v.email+' を'+name+'しますか？'))return updateDoc(row.ref,{status})})
 }
 }
}
function openList(admin){
 allowed=true;$('list').hidden=false;$('apply').hidden=true
 stopList?.()
 const own=new Map(),shared=new Map(),listeners=[]
 let active=true
 const filter=$('gradeFilter')
 filter.value='all'
 $('shareStatus').textContent=''
 function renderList(){
 if(!active)return
 const all=new Map([...shared,...own])
 const rows=[...all.values()].filter(row=>filter.value==='all'||splitTitle(row.data().title).grade===filter.value)
 $('items').replaceChildren()
 if(!rows.length)$('items').textContent=all.size?'この学年の教材はありません。':'「新規作成」から最初の教材を作りましょう。'
 for(const row of rows.sort((a,b)=>(b.data().updatedAt?.seconds||0)-(a.data().updatedAt?.seconds||0))){
 const d=row.data(),info=splitTitle(d.title),owner=document.createElement('span')
 owner.dataset.owner=d.ownerId;showOwner(owner)
 const a=card($('items'),info.title,owner),box=a.firstChild
 const badge=document.createElement('span'),stamp=document.createElement('small')
 badge.className=info.grade?'year':'year unset'
 badge.textContent=info.grade||'学年未設定'
 box.firstChild.prepend(badge)
 box.append(' ／ '+d.rows.length+'語 ／ '+(d.published?'公開中':'非公開'),stamp)
 if(row.metadata.hasPendingWrites)stamp.textContent='保存中…'
 else showDate(stamp,row.id)
 if(d.published)action(a,'リンク・QR',()=>share(row.id))
 const manager=admin||d.ownerId===user.uid
 if(manager)action(a,'編集',()=>edit(row))
 else action(a,'閲覧',()=>window.open('study.html?id='+encodeURIComponent(row.id),'_blank','noopener'))
 action(a,'複製',()=>edit(row,true))
 if(!manager)continue
 action(a,'削除',()=>{if(confirm('「'+d.title+'」を削除しますか？ 元に戻せません。'))return deleteDoc(row.ref)})
 }
 }
 filter.onchange=renderList
 function listen(source,target){
 listeners.push(onSnapshot(source,{includeMetadataChanges:true},s=>{
 if(!active||s.metadata.fromCache)return
 target.clear()
 for(const row of s.docs){
 const d=row.data()
 if(target===shared?d.published===true&&d.ownerId!==user.uid:admin||d.ownerId===user.uid)target.set(row.id,row)
 }
 renderList()
 },e=>{
 if(!active)return
 target.clear();renderList()
 if(target===shared)$('shareStatus').textContent='他の教員の公開教材を取得できません。管理者に共有設定をご確認ください。'
 else fail(e)
 }))
 }
 stopList=()=>{active=false;filter.onchange=null;listeners.forEach(unsubscribe=>unsubscribe())}
 listen(admin?decks:query(decks,where('ownerId','==',user.uid)),own)
 if(!admin)listen(query(decks,where('published','==',true)),shared)
}
let generation=0
onAuthStateChanged(auth,async u=>{
 const attempt=++generation
 names.clear();dates.clear()
 stop.forEach(f=>f());stop=[];stopList?.();allowed=false;user=u;current=null
 for(const k of ['apply','list','admin','edit'])$(k).hidden=true
 $('items').replaceChildren();$('people').replaceChildren();$('rows').value='';$('title').value=''
 $('start').hidden=!!u;$('out').hidden=!u;$('who').textContent=u?.email||''
 message('')
 if(!u)return
 const token=await u.getIdTokenResult().catch(e=>{fail(e);return null})
 if(!token||generation!==attempt)return
 if(token.signInProvider!=='google.com'){message('学校のGoogleアカウントを使用してください。');return}
 if(!u.emailVerified||!/^([^@]+)@sagami[.]tokai[.]ed[.]jp$/.test(u.email)){message('学校のGoogleアカウントでログインし直してください。');return}
 let admin=false
 try {
   await getDocsFromServer(query(people,limit(1)))
   admin=true
 } catch(e) {
   if(e.code!=='permission-denied'){if(attempt===generation)fail(e);return}
 }
 if(attempt!==generation)return
 if(admin){
 $('admin').hidden=false;stop.push(onSnapshot(people,s=>{if(attempt===generation)manage(s)},fail));openList(true);return
 }
 const ref=doc(people,u.uid),auto=!/^[0-9]+$/.test(u.email.split('@')[0])
 let attempted=false
 function lock(){
 allowed=false;stopList?.();$('list').hidden=$('edit').hidden=true
 $('items').replaceChildren();$('apply').hidden=false;$('request').hidden=true
 }
 stop.push(onSnapshot(ref,{includeMetadataChanges:true},async s=>{
 if(attempt!==generation||s.metadata.hasPendingWrites)return
 if(s.metadata.fromCache&&!allowed)return
 const status=s.data()?.status
 if(status==='approved'&&s.data().email===u.email){if(!allowed)openList(false);return}
 lock()
 if(auto&&(!s.exists()||status==='pending')&&!attempted){
 attempted=true;$('state').textContent='利用資格を確認しています…'
 try{
 if(s.exists())await updateDoc(ref,{status:'approved'})
 else await setDoc(ref,{email:u.email,name:u.displayName||'',status:'approved',createdAt:serverTimestamp()})
 }catch(e){
 if(attempt!==generation)return
 $('state').textContent='自動登録が完了しませんでした。管理者に設定をご確認ください。'
 fail(e)
 }
 return
 }
 $('request').hidden=auto||s.exists()
 $('state').textContent=!s.exists()?'管理者の承認が必要です。氏名と学校メールを登録して申請してください。':
 status==='revoked'?'利用停止中です。管理者にお問い合わせください。':
 status==='approved'?'登録したメールアドレスと一致しません。管理者にお問い合わせください。':labels[status]
 },e=>{if(attempt===generation){lock();fail(e)}}))
})
function parse(){
 let data=$('rows').value.trimEnd().split(/\r?\n/).filter(x=>x.trim()).map(x=>x.split('\t').map(s=>s.trim()))
 if(/^(part|part番号|英語|英単語)$/i.test(data[0]?.[0])&&/英語|英単語|日本語/.test(data[0].join()))data.shift()
 if(!data.length||data.length>200)throw Error('1〜200語を入力してください。')
 return data.map((r,i)=>{
 if(r.length===2)r=['1',r[0],'-',r[1]]
 if(r.length===4)r.push('')
 if(r.length!==5||!r[1]||!r[3]||r.some(x=>x.length>200))throw Error((i+1)+'語目を確認してください。タブ区切りの2・4・5列で、各セルは200文字までです。')
 r[0]=r[0].replace(/^part\s*/i,'')||'1';r[2]=r[2]||'-';r[3]=jaDots(r[3]);return r
 })
}
const choices=new Map()
const rowKey=r=>JSON.stringify(r.slice(0,4))
function updateGroups(){
 const list=$('partList')
 list.replaceChildren()
 if(!$('partBox').open)return
 let rows
 try{rows=parse()}catch(e){list.textContent=e.message;return}
 for(const r of rows){
 const line=document.createElement('label'),select=document.createElement('select')
 line.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:12px;padding:7px 0;border-bottom:1px solid #dde7e5'
 line.textContent=r[1]+'　'+r[2]+'　'+r[3]
 select.add(new Option('自動（'+groups[classify(r)]+'）',''))
 for(const g of groups)select.add(new Option(g,g))
 const k=rowKey(r)
 select.value=choices.get(k)||''
 select.onchange=()=>{if(select.value)choices.set(k,select.value);else choices.delete(k);updateGroups()}
 line.append(select);list.append(line)
 }
}
$('partBox').ontoggle=updateGroups
function read(){
 const title=$('title').value.trim()
 if(!title)throw Error('教材タイトルを入力してください。')
 const grade=$('grade').value
 return {title:grade?'【'+grade+'】 '+title:title,palette:JSON.parse($('rows').dataset.palette||'null'),rows:parse().map(v=>JSON.stringify(choices.has(rowKey(v))?[...v,choices.get(rowKey(v))]:v))}
}
function count(){updateGroups();try{$('count').textContent=parse().length+' 語'}catch(e){$('count').textContent=e.message}}
$('rows').oninput=count
function fill(d){
 choices.clear()
 for(const v of d.rows){const r=Array.isArray(v)?v:JSON.parse(v);if(groups.includes(r[5]))choices.set(rowKey(r),r[5])}
 $('rows').dataset.palette=JSON.stringify(d.palette||null)
 const info=splitTitle(d.title)
 $('grade').value=info.grade;$('title').value=info.title;$('rows').value=d.rows.map(v=>(Array.isArray(v)?v:JSON.parse(v)).slice(0,5).map((t,i)=>i===3?jaDots(t):t).join('\t')).join('\n');count()
}
function edit(row,duplicate=false){
 current=duplicate?null:row
 $('edit').hidden=false;$('draft').hidden=$('publish').hidden=!allowed
 $('head').textContent=!allowed?'体験版':current?'教材を編集':'新規作成'
 fill(row?row.data():{title:'',rows:[]});if(duplicate)$('title').value+=' コピー'
 $('edit').scrollIntoView()
}
$('trial').onclick=$('create').onclick=()=>edit()
$('cancel').onclick=()=>$('edit').hidden=true
bind($('sample'),async()=>{if(!$('rows').value||confirm('入力内容を見本に置き換えますか？'))fill(await (await fetch('sample.json')).json())})
bind($('preview'),()=>{sessionStorage.preview=JSON.stringify(read());window.open('study.html?id=preview','_blank')})
function share(id){
 const u=new URL('study.html',location.href);u.searchParams.set('id',id)
 $('url').value=$('open').href=u.href
 const m=qr(0,'M');m.addData(u.href);m.make();$('code').innerHTML=m.createSvgTag(5,20)
 $('copy').textContent='コピー';$('share').showModal()
}
$('close').onclick=()=>$('share').close()
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('url').value);$('copy').textContent='コピー済み'}catch{$('url').select();$('copy').textContent='選択中'}}
for(const published of [true,false])bind($(published?'publish':'draft'),async()=>{
 if(!allowed)return
 const data={...read(),published,updatedAt:serverTimestamp()}
 if(!confirm(published?'リンクを知る人全員が閲覧できます。公開しますか？':'非公開で保存します。配布済みのリンクも閲覧できなくなります。'))return
 let ref=current?.ref
 if(ref)await updateDoc(ref,data)
 else ref=await addDoc(decks,{...data,ownerId:user.uid})
 $('edit').hidden=true;$('list').scrollIntoView()
 if(published)share(ref.id)
})

