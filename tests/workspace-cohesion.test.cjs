const assert=require('node:assert/strict');
const fs=require('node:fs');
const test=require('node:test');
const vm=require('node:vm');
const M=require('../public/layout-model-v784.js');

test('scaled layout previews leave room for the unscaled card height',()=>{
 const source=fs.readFileSync('public/layout-editor-v784.js','utf8');
 const packCode=source.slice(source.indexOf('const packing='),source.indexOf('function applyExtended'));
 const style=()=>{const data=new Map();return {setProperty:(k,v)=>data.set(k,v),removeProperty:k=>data.delete(k),getPropertyValue:k=>data.get(k)};};
 const grid={style:style(),classList:{toggle(){}},isConnected:true};
 const item=id=>({id,w:12,n:{parentElement:grid,style:style(),offsetHeight:100,getBoundingClientRect:()=>({height:60})}});
 const items=[item('first'),item('second')];
 vm.runInNewContext(packCode+'\npackGrid(grid,items,"desktop",12);',{
  M,grid,items,cols:()=>12,getComputedStyle:()=>({display:'block'}),requestAnimationFrame:()=>{}
 });
 assert.equal(items[0].n.style.getPropertyValue('grid-row'),'1 / span 29');
 assert.equal(items[1].n.style.getPropertyValue('grid-row'),'30 / span 29');
});
