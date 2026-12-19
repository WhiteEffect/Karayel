// The bootstrap lives in the game's frame. It does not use site cookies or execute
// code from the release host until the publisher signature and payload match.
const api=window.ZonelyMinigame
const practice=!!document.querySelector('meta[name="karayel-site-trial"]')&&!api
const root='https://raw.githubusercontent.com/WhiteEffect/Karayel/arena/'
const text=document.getElementById('state'),form=document.getElementById('start')
const field=document.getElementById('key'),pick=form.querySelector('[type=file]')
const progress=form.querySelector('progress'),button=form.querySelector('button')
const decode=new TextDecoder(),bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
const utf=s=>new TextEncoder().encode(s)
const algo={name:'ECDSA',namedCurve:'P-256',hash:'SHA-256'}
const key=crypto.subtle?.importKey('spki',bytes(KY_PUBLIC),algo,false,['verify'])
const pause=ms=>new Promise(done=>setTimeout(done,ms))
function compare(a,b){
 const old=b.split('.')
 return a.split('.').map((x,i)=>+x-Number(old[i])).find(x=>x!==0)||0
}
function need(ok){if(!ok)throw Error('verify')}
async function signed(str){
 need(str.length<4096)
 const {info,sig}=JSON.parse(str)
 need(await crypto.subtle.verify(algo,await key,bytes(sig),utf(info)))
 const m=JSON.parse(info)
 need(m.game==='Karayel'&&m.format===1&&/^\d{1,6}\.\d{1,6}\.\d{1,6}$/.test(m.version)&&compare(m.version,KY_FLOOR)>=0)
 need(/^[a-f0-9]{64}$/.test(m.sha)&&Number.isSafeInteger(m.size)&&m.size>28&&m.size<=100000000)
 return m
}
async function request(path,timeout){
 const r=await fetch(root+path,{credentials:'omit',cache:path.startsWith('aktif')?'no-store':'default',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(timeout)})
 if(!r.ok)throw Error('network')
 return r
}
async function latest(){
 const r=await request('aktif.json?t='+Math.floor(Date.now()/30000),12000)
 return signed(await r.text())
}
async function download(m,notify){
 const output=new Uint8Array(m.size),block=6*1024*1024
 let offset=0,n=0
 async function worker(){
  while(offset<m.size){
   const start=offset
   offset+=block
   const path=m.sha+'/'+(start/block)+'.kyp'
   const buf=await (await request(path,60000)).arrayBuffer()
   need(buf.byteLength===Math.min(block,m.size-start))
   output.set(new Uint8Array(buf),start)
   n+=buf.byteLength
   notify?.(n/m.size)
  }
 }
 await Promise.all([worker(),worker(),worker()])
 return output
}
async function unseal(m,data,pass){
 const digest=await crypto.subtle.digest('SHA-256',data)
 need(data.length===m.size&&Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')===m.sha)
 try{
  return await crypto.subtle.decrypt({name:'AES-GCM',iv:data.subarray(0,12),additionalData:utf('Karayel/'+m.version)},pass,data.subarray(12))
 }catch{throw Error('password')}
}
async function unpack(data){
 const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))
 const doc=new DOMParser().parseFromString(await new Response(stream).text(),'text/html')
 const scripts=doc.querySelectorAll('script:not([type="text/plain"])')
 need(doc.querySelector('meta[name="karayel-public-room"]')&&scripts.length===1&&!scripts[0].src)
 if(practice)doc.querySelector('meta[name="karayel-public-room"]').name='karayel-site-trial'
 const script=document.createElement('script')
 script.textContent=scripts[0].textContent
 scripts[0].remove()
 document.head.replaceChildren(...doc.head.childNodes)
 document.body.replaceChildren(...doc.body.childNodes)
 document.body.append(script)
}
async function updates(current,pass){
 for(;;){
  await pause(30000)
  try{
   const next=await latest()
   if(compare(next.version,current.version)<=0)continue
   // Fetch and authenticate all new bytes before interrupting an active match.
   await unseal(next,await download(next),pass)
   const msg=document.createElement('div')
   msg.id='kyUpgrade';msg.setAttribute('role','alert');document.body.append(msg)
   const end=Date.now()+15000
   while(Date.now()<end){
    msg.textContent='Güncelleme hazır · '+next.version+' · '+Math.ceil((end-Date.now())/1000)+' saniye sonra oda kapanacak.'
    await pause(250)
   }
   msg.textContent='Kayıt tamamlanıyor…'
   await Promise.race([pause(3000),Promise.resolve().then(()=>window.karayelFinish?.()).catch(()=>{})])
   try{await Promise.race([pause(1000),api?.disconnect?.()])}catch{}
   if(practice){parent.postMessage({type:'ky-trial-refresh'},'*');return}
   msg.textContent='Güncelleme hazır. Odayı kapatıp yeniden gir.'
   try{location.reload()}catch{}
   return
  }catch{ /* Retry later. An unreachable host must not end a match. */ }
 }
}
let cached
field.onkeydown=e=>{if(e.key==='Enter'&&!e.repeat)button.click()}
button.onclick=async e=>{
 e.preventDefault()
 if(button.disabled)return
 button.disabled=true;progress.hidden=false;progress.value=0
 try{
  const invite=field.value.trim()
  field.value=''
  if(!/^[\w-]{43}$/.test(invite))throw Error('password')
  const pass=await crypto.subtle.importKey('raw',bytes(invite.replace(/-/g,'+').replace(/_/g,'/')+'='),'AES-GCM',false,['decrypt'])
  text.textContent='Sürüm doğrulanıyor…'
  const file=pick.files[0]
  if(!cached||cached.file!==file){
   if(file){
    need(file.size<100004096)
    const all=new Uint8Array(await file.arrayBuffer()),pos=all.indexOf(10)
    need(pos>0&&pos<4096)
    cached={file,m:await signed(decode.decode(all.subarray(0,pos))),data:all.subarray(pos+1)}
   }else{
    const m=await latest()
    text.textContent='Karayel '+m.version+' indiriliyor…'
    cached={file,m,data:await download(m,n=>progress.value=n)}
   }
  }
  progress.value=1
  const m=cached.m,plain=await unseal(m,cached.data,pass)
  cached=null
  text.textContent='Arena hazırlanıyor…'
  await unpack(plain)
  updates(m,pass)
 }catch(err){
  text.textContent=err.message==='password'?'Davet anahtarını kontrol et.':err.message==='verify'?'Paket doğrulanamadı. Oyun açılmadı.':'Paket alınamadı. Tekrar dene veya imzalı .kar dosyasını seç.'
  button.disabled=false;progress.hidden=true
 }
}
async function init(){
 if(!key||!window.DecompressionStream){text.textContent='Güvenli bağlantı ve güncel tarayıcı gerekli.';return}
 if(practice){
  text.textContent='Tek kişilik deneme · Sezon dışı. İlerleme bu oturumda kalır.'
  form.hidden=false
  return
 }
 if(!api?.identity?.get){text.textContent='Bu başlatıcıyı Karayel oyun odasından aç.';return}
 try{
  const {player}=await api.identity.get()
  if(!player||player.player_type==='guest'||!(Number(player.user_id)>0))throw Error()
  text.textContent='Hoş geldin, '+player.username+'.'
  form.hidden=false
 }catch{text.textContent='Odaya girmek için site hesabınla giriş yap.'}
}
init()
