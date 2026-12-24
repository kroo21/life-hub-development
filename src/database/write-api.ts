import {createRecord,renameRecord,archiveRecord} from './record-mutations';
import type {Profile} from './normalize-legacy';
type DB=Parameters<typeof createRecord>[0];
const response=(data:unknown,status:number)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
/** Invoke only after owner session validation. Disabled until explicitly enabled in sandbox. */
export async function recordWriteApi(request:Request,env:{DB:DB;PROFILE:Profile;DATABASE_WRITES?:string},databaseId:string,recordId?:string){
 if(env.DATABASE_WRITES!=='enabled')return response({error:'Writes disabled'},405);
 if(!['fresh','populated'].includes(env.PROFILE))return response({error:'Invalid profile'},403);
 if(request.headers.get('Origin')!==new URL(request.url).origin)return response({error:'Origin rejected'},403);
 const method=request.method;
 if(!(method==='POST'&&!recordId||['PATCH','DELETE'].includes(method)&&recordId))return response({error:'Method not allowed'},405);
 let title='';
 if(method!=='DELETE'){
  if(request.headers.get('Content-Type')?.split(';')[0].trim()!=='application/json')return response({error:'JSON required'},415);
  try{
   const reader=request.body?.getReader();if(!reader)return response({error:'Body required'},400);
   const decoder=new TextDecoder();let raw='',size=0;
   while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>8192){await reader.cancel();return response({error:'Body too large'},413);}raw+=decoder.decode(value,{stream:true});}
   const body=JSON.parse(raw+decoder.decode());
   if(!body||typeof body.title!=='string'||!body.title.trim()||body.title.length>500)return response({error:'Invalid title'},400);
   title=body.title;
  }catch{return response({error:'Invalid body'},400);}
 }
 try{
  if(method==='POST'){const record=await createRecord(env.DB,env.PROFILE,databaseId,title);return record?response(record,201):response({error:'Database not found'},404);}
  const ok=method==='PATCH'?await renameRecord(env.DB,env.PROFILE,databaseId,recordId!,title):await archiveRecord(env.DB,env.PROFILE,databaseId,recordId!);
  return ok?response({ok:true},200):response({error:'Editable record not found'},404);
 }catch{return response({error:'Database write unavailable'},503);}
}
