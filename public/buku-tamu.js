(()=>{
 const q=id=>document.getElementById(id);
 const form=q('buku-tamu'),endpoint=form.action,send=form.querySelector('button'),author=q('penulis'),message=q('doa'),list=q('kumpulan'),info=q('info-doa'),note=q('hasil-doa');
 const more=q('doa-lain'),refresh=q('muat-doa');
 let requestNo=0,visible=5,previous='',id='',items=[],moderator=false,lastRead=0;
 const isNetlify=endpoint.includes('/.netlify/');
 const count=()=>q('tersisa').textContent=message.value.length+'/600';
 author.value=q('nama').value;
 q('nama').addEventListener('change',()=>{if(!author.value)author.value=q('nama').value});
 message.oninput=count;
 for(const field of [author,message])field.addEventListener('input',()=>field.setCustomValidity(''));
 const say=(text,error=false)=>{note.textContent=text;note.classList.toggle('eror',error)};
 async function api(method='GET',body,token){
  if(!/^https?:$/.test(location.protocol))throw Error();
  const headers={Accept:'application/json'};
  if(body)headers['Content-Type']='application/json';
  if(token)headers.Authorization='Bearer '+token;
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),15000);
  try{
   const res=await fetch(endpoint,{method,body:body?JSON.stringify(body):undefined,headers,cache:'no-store',signal:ctrl.signal});
   if(!res.ok)throw Error(String(res.status));
   const data=await res.json();
   if(!data.ok)throw Error();
   return data;
  }finally{clearTimeout(timer)}
 }
 function render(){
  const top=list.scrollTop;
  list.replaceChildren();
  info.textContent=items.length?'':'Belum ada ucapan. Jadilah yang pertama menulis untuk kami.';
  for(const entry of items.slice(0,visible)){
   const row=document.createElement('article'),name=document.createElement('h4'),text=document.createElement('p');
   name.textContent=entry.nama;text.textContent=entry.pesan;
   if(moderator||(isNetlify&&location.hash==='#kelola-ucapan')){
    const del=document.createElement('button');del.type='button';del.textContent='Hapus';
    del.onclick=async()=>{
     if(!confirm('Hapus ucapan dari '+entry.nama+'?'))return;
     const token=isNetlify?prompt('Masukkan kunci pengelola ucapan.'):'';
     if(isNetlify&&!token)return;
     try{await api('DELETE',{id:entry.id},token);await read()}catch{info.textContent='Ucapan belum terhapus. Periksa akses pengelola dan coba lagi.'}
    };
    row.append(del);
   }
   row.append(name,text);list.append(row);
  }
  more.hidden=visible>=items.length;
  list.scrollTop=top;
 }
 async function read(){
  const ticket=++requestNo;
  refresh.disabled=true;
  try{
   const result=await api();
   if(ticket!==requestNo)return;
   moderator=result.moderator===true;
   items=result.items;lastRead=Date.now();render();
  }catch{
   if(ticket===requestNo)info.textContent='Ucapan belum bisa dimuat. Tekan tombol muat ulang untuk mencoba lagi.';
  }finally{if(ticket===requestNo)refresh.disabled=false}
 }
 form.onsubmit=async event=>{
  event.preventDefault();
  if(send.disabled)return;
  for(const field of [author,message]){
   if(!field.value.trim()){field.setCustomValidity('Silakan isi bagian ini.');field.reportValidity();return}
  }
  const data={nama:author.value.trim(),pesan:message.value.trim(),situs:form.elements.situs.value};
  const key=JSON.stringify(data);
  if(key!==previous){id=crypto.randomUUID();previous=key}
  send.disabled=message.disabled=author.disabled=true;
  say('Sedang mengirim ucapan…');
  try{
   const result=await api('POST',{...data,id});
   requestNo++;refresh.disabled=false;
   items=[result.entry,...items.filter(e=>e.id!==result.entry.id)];
   render();list.scrollTop=0;lastRead=0;
   message.value='';count();previous='';
   say('Terima kasih! Ucapan Anda sudah tampil di buku tamu.');
   read();
  }catch(e){
   say(e.message==='400'?'Periksa nama dan ucapan. Gunakan teks tanpa tautan.':'Pengiriman belum terkonfirmasi. Silakan coba lagi.',true);
  }finally{send.disabled=message.disabled=author.disabled=false}
 };
 refresh.onclick=read;
 more.onclick=()=>{const before=list.scrollHeight;visible+=5;render();list.scrollTop=Math.max(0,before-36)};
 let showing=false;
 const update=()=>{if(showing&&!document.hidden&&!refresh.disabled&&Date.now()-lastRead>25000)read()};
 if('IntersectionObserver' in window){
  new IntersectionObserver(([e])=>{showing=e.isIntersecting;update()},{rootMargin:'200px'}).observe(q('ucapan'));
 }else{showing=true;update()}
 document.addEventListener('visibilitychange',update);
 setInterval(update,30000);
})();
