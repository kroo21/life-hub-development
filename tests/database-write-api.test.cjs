const {test}=require('node:test');
const assert=require('node:assert/strict');
const ts=require('typescript'),fs=require('node:fs'),Module=require('node:module'),path=require('node:path');
const cache=new Map();
function load(name){
 if(cache.has(name))return cache.get(name).exports;
 const filename=path.resolve('src/database',name+'.ts'),m=new Module(filename);
 cache.set(name,m);
 m.require=id=>id.startsWith('./')?load(id.slice(2)):require(id);
 m._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,filename);
 return m.exports;
}
const {recordWriteApi}=load('write-api'),{configWriteApi}=load('config-write-api');
const req=(method,body,origin='https://example.test')=>new Request('https://example.test/api/databases/d',{method,headers:{Origin:origin,'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})});
test('disabled and cross-origin writes never touch database',async()=>{
 const DB={prepare(){throw new Error('Unexpected SQL')}};
 for(const handler of [recordWriteApi,(r,e,d)=>configWriteApi(r,e,d,'properties')]){
  assert.equal((await handler(req('POST',{title:'A'}),{DB,PROFILE:'fresh'},'d')).status,405);
  assert.equal((await handler(req('POST',{},'https://other.test'),{DB,PROFILE:'fresh',DATABASE_WRITES:'enabled'},'d')).status,403);
 }
});
test('record writes validate titles and scope updates',async()=>{
 const calls=[];const DB={prepare(sql){return {bind(...args){calls.push({sql,args});return this},async run(){return {success:true,meta:{changes:1}}}}}};
 const env={DB,PROFILE:'fresh',DATABASE_WRITES:'enabled'};
 assert.equal((await recordWriteApi(req('POST',{title:''}),env,'d')).status,400);
 assert.equal(calls.length,0);
 assert.equal((await recordWriteApi(req('PATCH',{title:'New'}),env,'d','r')).status,200);
 assert.match(calls[0].sql,/legacy_source IS NULL/);
 assert.deepEqual(calls[0].args.slice(-4),['r','d','d','fresh']);
 assert.equal((await configWriteApi(req('DELETE'),env,'d','views','v')).status,200);
 assert.deepEqual(calls[1].args,['v','d','d','fresh']);
});
