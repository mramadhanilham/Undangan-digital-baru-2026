const $=s=>document.querySelector(s);
const query=new URLSearchParams(location.search);
const guest=(query.get('to')||query.get('kepada')||query.get('untuk')||'').trim().replace(/\s+/g,' ').slice(0,75);
if(guest){
 $('#penerima').textContent=guest;
 $('#nama').value=guest;
 if(guest.length>24)$('#penerima').style.fontSize='1.22rem';
}
const audio=$('#audio'),music=$('#music');
let touched=false;
audio.volume=.45;
function syncSound(){
 music.setAttribute('aria-pressed',String(!audio.paused));
 music.title=audio.paused?'Putar musik':'Jeda musik';
 music.setAttribute('aria-label',music.title);
}
audio.onpause=audio.onplay=syncSound;
function play(){audio.play().catch(syncSound)}
music.onclick=()=>{touched=true;if(audio.paused)play();else audio.pause()};
for(let i=0;i<46;i++){
 let item=document.createElement('i');
 item.style.cssText='left:'+Math.random()*100+'%;top:'+(Math.random()*90+20)+'%;animation-delay:-'+Math.random()*9+'s;animation-duration:'+(4+Math.random()*7)+'s';
 $('#light').appendChild(item);
}
const inside=$('main'),front=$('#sampul');
function displayInside(opened){
 front.hidden=opened;inside.hidden=!opened;scheduleCover();
 document.body.classList.toggle('inside',opened);
 window.scrollTo(0,0);
 if(opened){
  $('#pembuka').focus({preventScroll:true});
  if(!touched)play();
 }else{
  audio.pause();$('#open').focus({preventScroll:true});
 }
}
$('#open').onclick=()=>{displayInside(true);active()};
$('#back').onclick=()=>displayInside(false);
document.querySelectorAll('a[href^="#"]').forEach(a=>a.onclick=e=>{
 e.preventDefault();
 menu(false);
 $(a.hash).scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
});
const sections=document.querySelectorAll('main section');
function active(){
 if(inside.hidden)return;
 let id='pembuka';
 sections.forEach(el=>{if(el.getBoundingClientRect().top<innerHeight*.4)id=el.id});
 document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.hash==='#'+id));
}
window.addEventListener('scroll',active,{passive:true});
const start=Date.parse('2027-06-19T09:00:00+07:00');
function tick(){
 let secs=Math.ceil((start-Date.now())/1000);
 if(secs<=0){
  $('.timer').hidden=true;
  $('#phase').textContent=Date.now()<start+28800000?'Hari Bahagia Kami':'Hari Pernikahan Kami';
  return;
 }
 document.querySelectorAll('.timer b').forEach((el,i)=>{
  const count=Math.floor(secs/[86400,3600,60,1][i])%[Infinity,24,60,60][i];
  el.textContent=String(count).padStart(2,'0');
 });
}
tick();setInterval(tick,1000);
const form=$('#konfirmasi'), note=$('#hasil'), submit=$('#kirim');
const answer=()=>form.elements.Kehadiran.value;
function updateFields(){
 const skip=answer()!=='Hadir';
 $('#rincian').hidden=skip;
 $('#jumlah').disabled=$('#sesi').disabled=skip;
}
form.onchange=updateFields;updateFields();
const safeText=s=>/^[=+\-@＝＋－＠]/u.test(s.trim())?"'"+s.trim():s.trim();
form.onsubmit=async event=>{
 event.preventDefault();
 if(submit.disabled)return;
 if(location.protocol==='file:'){
  note.textContent='File ini dibuka dari perangkat Anda. Gunakan tautan undangan online untuk mengirim RSVP.';
  note.classList.add('gagal');return;
 }
 const data=new URLSearchParams(new FormData(form));
 data.set('form-name','RSVP');
 data.set('Nama',safeText($('#nama').value));
 data.set('Ucapan',safeText($('#pesan').value));
 if(answer()!=='Hadir'){data.set('Acara','');data.set('Jumlah','0')}
 const fields=[...form.elements].filter(el=>!el.disabled&&'disabled' in el);
 fields.forEach(el=>el.disabled=true);
 form.setAttribute('aria-busy','true');
 note.classList.remove('gagal');
 note.textContent='Sedang mengirim konfirmasi…';
 $('#teksKirim').textContent='Mengirim…';
 let failure='Pengiriman belum dapat dipastikan. Periksa koneksi Anda atau hubungi Sinta dan Ilham.';
 const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),20000);
 try{
  const result=await fetch('/',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:data.toString(),signal:controller.signal});
  if(!result.ok){
   failure=[404,405].includes(result.status)
    ?'Layanan RSVP belum tersedia ('+result.status+'). Silakan hubungi Sinta dan Ilham.'
    :'Server belum menerima RSVP ('+result.status+'). Silakan coba lagi nanti.';
   throw Error();
  }
  const responseText=await result.text();
  if(/<form\b[^>]*\b(?:name=["']?RSVP\b|id=["']?konfirmasi\b)/i.test(responseText)){
   failure='Penyimpanan RSVP belum dapat dipastikan. Silakan hubungi Sinta dan Ilham.';
   throw Error();
  }
  form.hidden=true;
  $('#ringkasan').textContent=answer()==='Hadir'?$('#sesi').value+' · '+$('#jumlah').value+' orang':answer();
  $('#diterima').hidden=false;
  $('#diterima').focus({preventScroll:true});
 }catch{
  note.classList.add('gagal');
  note.textContent=failure;
  $('#teksKirim').textContent='Kirim ulang';
  fields.forEach(el=>el.disabled=false);updateFields();
 }finally{clearTimeout(timer);form.removeAttribute('aria-busy')}
};
const covers=[...document.querySelectorAll('.paintings img')];
const choices=[...document.querySelectorAll('.pager button:not(#toggleSlides)')];
const toggle=$('#toggleSlides'),motion=matchMedia('(prefers-reduced-motion:reduce)');
let rotating=!motion.matches,currentCover=0,coverTask;
function scheduleCover(){
 clearInterval(coverTask);
 toggle.classList.toggle('paused',!rotating);
 toggle.setAttribute('aria-label',rotating?'Jeda pergantian foto':'Putar pergantian foto');
 if(rotating&&!front.hidden&&!document.hidden)coverTask=setInterval(()=>setCover(currentCover+1,false),6000);
}
function setCover(n,manual=true){
 currentCover=(n+covers.length)%covers.length;
 covers.forEach((img,i)=>{
  img.classList.toggle('shown',i===currentCover);
  img.setAttribute('aria-hidden',String(i!==currentCover));
  choices[i].setAttribute('aria-pressed',String(i===currentCover));
 });
 if(manual){rotating=false;scheduleCover()}
}
choices.forEach((b,i)=>b.onclick=()=>setCover(i));
toggle.onclick=()=>{rotating=!rotating;scheduleCover()};
let startPosition;
$('.paintings').addEventListener('touchstart',e=>startPosition=e.touches[0],{passive:true});
$('.paintings').addEventListener('touchend',e=>{
 if(!startPosition)return;
 const dx=e.changedTouches[0].clientX-startPosition.clientX,dy=e.changedTouches[0].clientY-startPosition.clientY;
 if(Math.abs(dx)>35&&Math.abs(dx)>Math.abs(dy))setCover(currentCover-Math.sign(dx));
 startPosition=null;
},{passive:true});
document.addEventListener('visibilitychange',scheduleCover);
motion.addEventListener?.('change',()=>{if(motion.matches){rotating=false;scheduleCover()}});
scheduleCover();

const more=$('#more'),links=$('#links');
function menu(open){
 links.hidden=!open;
 more.setAttribute('aria-expanded',String(open));
 more.setAttribute('aria-label',open?'Tutup menu':'Buka menu');
}
more.onclick=()=>menu(links.hidden);
document.addEventListener('click',e=>{if(!e.target.closest('#more,#links'))menu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!links.hidden){menu(false);more.focus()}});
$('#return').onclick=()=>displayInside(false);
$('.map').ontoggle=()=>{
 const map=$('.map iframe');
 if($('.map').open&&!map.hasAttribute('src'))map.src=map.dataset.src;
};
const zoom=$('#zoom'),photos=Array.from(document.querySelectorAll('.shot')),large=$('#large');
let index=0;
function slide(n){
 index=(n+photos.length)%photos.length;
 const photo=photos[index].querySelector('img');
 large.src=photo.src;large.alt=photo.alt;
 $('#index').textContent=(index+1)+' / '+photos.length;
}
photos.forEach((el,i)=>el.onclick=()=>{slide(i);zoom.showModal()});
$('#previous').onclick=()=>slide(index-1);
$('#next').onclick=()=>slide(index+1);
zoom.onkeydown=e=>{if(e.key==='ArrowLeft')slide(index-1);if(e.key==='ArrowRight')slide(index+1)};
let startX;
large.ontouchstart=e=>startX=e.changedTouches[0].clientX;
large.ontouchend=e=>{const dx=e.changedTouches[0].clientX-startX;if(Math.abs(dx)>45)slide(index-Math.sign(dx))};
document.querySelectorAll('dialog').forEach(d=>{
 d.querySelector('.close').onclick=()=>d.close();
 d.addEventListener('click',e=>{
  const b=d.getBoundingClientRect();
  if(e.target===d&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))d.close();
 });
});
const share=$('#bagikan'),statusLine=$('#shareStatus'),toast=$('#toast');
let noticeTimer;
async function copyText(value,notice){
 let done=false;
 try{await navigator.clipboard.writeText(value);done=true}catch{
  const box=document.createElement('textarea');
  box.style.cssText='position:fixed;top:0;left:0;opacity:0';
  box.value=value;(share.open?share:document.body).append(box);
  box.select();
  try{done=document.execCommand('copy')}catch{}finally{box.remove()}
 }
 const msg=done?notice:'Tekan lama teks yang ingin disalin, lalu pilih Salin.';
 if(share.open){
  statusLine.textContent=msg;
  if(!done)$('#link').select();
 }else{
  toast.textContent=msg;toast.hidden=false;clearTimeout(noticeTimer);
  noticeTimer=setTimeout(()=>toast.hidden=true,3000);
 }
}
document.querySelectorAll('[data-copy]').forEach(el=>el.onclick=()=>{
 const id=el.dataset.copy;
 copyText(document.getElementById(id).textContent,id==='alamat'?'Alamat disalin.':'Nomor rekening disalin.');
});
function setLink(){
 const url=new URL('/',location.href);
 const person=$('#target').value.trim();
 if(person)url.searchParams.set('to',person);
 $('#link').value=url.href;
 statusLine.textContent='';
 const text='Assalamu’alaikum warahmatullahi wabarakatuh.\n\n'+(person?'Kepada Yth. '+person+',\n\n':'')+'Dengan bahagia kami mengundang Anda ke pernikahan Yaasinta & Ilham pada Sabtu, 19 Juni 2027 di Graha UPB, Pontianak.\n\nAkad nikah pukul 09.00 WIB sampai selesai.\nResepsi pukul 13.30–17.00 WIB.\n\nUndangan dan konfirmasi kehadiran\n'+url.href+'\n\nTerima kasih atas doa dan restu Anda.';
 $('#sendWA').href='https://wa.me/?text='+encodeURIComponent(text);
}
$('#share').onclick=()=>{setLink();share.showModal()};
$('#copyURL').onclick=()=>copyText($('#link').value,'Tautan undangan disalin.');
$('#link').onclick=e=>e.target.select();
$('#target').oninput=setLink;
