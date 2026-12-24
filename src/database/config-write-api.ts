import {createDatabase,renameDatabase} from './database-mutations';
import {createProperty,renameProperty,deleteEmptyProperty,setPropertyValue} from './property-mutations';
import {createView,updateView,deleteView} from './saved-views';
import type {Profile} from './normalize-legacy';
type DB=Parameters<typeof createProperty>[0];
const reply=(data:unknown,status:number)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
export async function configWriteApi(request:Request,env:{DB:DB;PROFILE:Profile;DATABASE_WRITES?:string},databaseId:string,kind:string,id?:string,propertyId?:string){
 if(env.DATABASE_WRITES!=='enabled')return reply({error:'Writes disabled'},405);
 if(!['fresh','populated'].includes(env.PROFILE)||request.headers.get('Origin')!==new URL(request.url).origin)return reply({error:'Forbidden'},403);
 const method=request.method;
 if(!(kind==='database'&&(method==='POST'||method==='PATCH')||kind==='properties'&&(method==='POST'&&!id||['PATCH','DELETE'].includes(method)&&id)||kind==='views'&&(method==='POST'&&!id||['PATCH','DELETE'].includes(method)&&id)||kind==='values'&&method==='PATCH'&&id&&propertyId))return reply({error:'Method not allowed'},405);
 let body:any={};
 if(method!=='DELETE'){
  if(request.headers.get('Content-Type')?.split(';')[0].trim()!=='application/json')return reply({error:'JSON required'},415);
  try{
   const reader=request.body?.getReader();if(!reader)return reply({error:'Body required'},400);
   const decoder=new TextDecoder();let raw='',size=0;
   while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>65536){await reader.cancel();return reply({error:'Body too large'},413);}raw+=decoder.decode(value,{stream:true});}
   body=JSON.parse(raw+decoder.decode());if(!body||typeof body!=='object'||Array.isArray(body))return reply({error:'Invalid body'},400);
  }catch{return reply({error:'Invalid body'},400);}
 }
 const args=[env.DB,env.PROFILE,databaseId] as const;
 try{
  let result:unknown;
  if(kind==='database')result=method==='POST'?await createDatabase(env.DB,env.PROFILE,body.name):await renameDatabase(...args,body.name);
  else if(kind==='properties')result=method==='POST'?await createProperty(...args,body.name,body.type,body.options):method==='PATCH'?await renameProperty(...args,id!,body.name):await deleteEmptyProperty(...args,id!);
  else if(kind==='views')result=method==='POST'?await createView(...args,body.name,body.type,body.query):method==='PATCH'?await updateView(...args,id!,body.name,body.type,body.query):await deleteView(...args,id!);
  else result=await setPropertyValue(...args,id!,propertyId!,body.type,body.value);
  return result?reply(result===true?{ok:true}:result,method==='POST'?201:200):reply({error:'Editable resource not found or operation prohibited'},404);
 }catch(e){return e instanceof Error&&e.message.startsWith('Invalid ')?reply({error:'Invalid configuration'},400):reply({error:'Database write unavailable'},503);}
}
