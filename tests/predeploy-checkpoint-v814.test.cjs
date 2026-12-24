'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const mod=import('../src/data-integrity-v814.mjs');
function fixture(){
 const objects=new Map();
 const env={PROFILE:'fresh',FILES:{
 async get(key){const o=objects.get(key);return o&&{...o,text:async()=>o.raw}},
 async put(key,raw,options){if(!objects.has(key))objects.set(key,{raw,customMetadata:options.customMetadata})}
 }};
 const row={revision:1,state_json:JSON.stringify({spaces:[],tasks:[]})};
 env.DB={prepare(){return {bind(profile){assert.equal(profile,'fresh');return {first:async()=>row}}}}};
 return {env,row,objects};
}
test('checkpoint verifies persisted snapshot and is idempotent',async()=>{const m=await mod,{env,row}=fixture();const a=await m.checkpoint(env,row),b=await m.checkpoint(env,row);assert.equal(a.revision,1);assert.match(a.sha256,/^[a-f0-9]{64}$/);assert.deepEqual(a,b);});
test('checkpoint rejects missing database',async()=>{const m=await mod,{env}=fixture();delete env.DB;await assert.rejects(m.protectCurrent(env),/Database unavailable/);});
test('checkpoint rejects denied writes',async()=>{const m=await mod,{env,row}=fixture();env.FILES.put=async()=>{throw Error('denied')};await assert.rejects(m.checkpoint(env,row),/denied/);});
test('checkpoint rejects missing readback',async()=>{const m=await mod,{env,row}=fixture();env.FILES.put=async()=>{};await assert.rejects(m.checkpoint(env,row),/verification failed/);});
test('checkpoint rejects corrupted stored bytes',async()=>{const m=await mod,{env,row,objects}=fixture();await m.checkpoint(env,row);objects.values().next().value.raw='corrupt';await assert.rejects(m.readCheckpoint(env,1),/checksum mismatch/);});
test('checkpoint rejects changed state at same revision',async()=>{const m=await mod,{env,row}=fixture();await m.checkpoint(env,row);row.state_json=JSON.stringify({spaces:[],tasks:[{id:'new'}]});await assert.rejects(m.checkpoint(env,row),/Revision changed without advancing/);});
