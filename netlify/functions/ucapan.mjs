import { getStore } from '@netlify/blobs';

async function guestbook(req,moderator,repo){
 const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
 const error=status=>reply({ok:false},status);
 try{
  if(req.method==='GET'){
   const items=await repo.all();
   return reply({ok:true,moderator,items:items.map(({id,nama,pesan})=>({id,nama,pesan}))});
  }
  if(!['POST','DELETE'].includes(req.method))return error(405);
  if(req.headers.get('origin')!==new URL(req.url).origin&&!(req.headers.get('origin')==='null'&&req.headers.get('sec-fetch-site')==='same-origin'))return error(403);
  if(req.method==='DELETE'&&!moderator)return error(403);
  if(!req.headers.get('content-type')?.startsWith('application/json')||Number(req.headers.get('content-length'))>6000)return error(400);
  const raw=await req.text();
  if(raw.length>6000)return error(400);
  let data;try{data=JSON.parse(raw)}catch{return error(400)}
  if(!data||typeof data.id!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(data.id))return error(400);
  const id=data.id;
  if(req.method==='DELETE'){await repo.remove(id);return reply({ok:true})}
  if(data.situs||typeof data.nama!=='string'||typeof data.pesan!=='string')return error(400);
  const nama=data.nama.trim().replace(/\s+/g,' '),pesan=data.pesan.trim();
  if(!nama||!pesan||nama.length>75||pesan.length>600||/https?:\/\/|www\.|[\u0000-\u0008\u000b\u000c\u000e-\u001f]/i.test(nama+' '+pesan))return error(400);
  const entry={id,nama,pesan};
  const saved=await repo.add(entry);
  if(saved.nama!==nama||saved.pesan!==pesan)return error(409);
  return reply({ok:true,entry});
 }catch{return error(503)}
}

function bookStore(store){
 const key='ucapan';
 const read=()=>store.getWithMetadata(key,{type:'json',consistency:'strong'});
 async function edit(change){
  for(let n=0;n<7;n++){
   const current=await read();
   const rows=current?.data??[];
   const result=change(rows);
   const check=current?{onlyIfMatch:current.etag}:{onlyIfNew:true};
   const saved=await store.setJSON(key,rows,check);
   if(saved.modified)return result;
   await new Promise(r=>setTimeout(r,40+n*40));
  }
  throw Error();
 }
 return {
  async all(){return (await read())?.data??[]},
  add(entry){return edit(rows=>{
    const old=rows.find(r=>r.id===entry.id);
    if(old)return old;
    if(rows.length>=3000)throw Error();
    rows.unshift(entry);return entry
  })},
  remove(id){return edit(rows=>{const i=rows.findIndex(row=>row.id===id);if(i>=0)rows.splice(i,1)})}
 }
}
export default async req=>{
 const key=process.env.KUNCI_UCAPAN;
 const admin=Boolean(key&&key.length>=16&&req.headers.get('authorization')==='Bearer '+key);
 return guestbook(req,admin,bookStore(getStore({name:'buku-tamu-yi',consistency:'strong'})));
};
