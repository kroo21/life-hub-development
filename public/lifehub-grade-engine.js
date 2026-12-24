/* Life Hub 5.2.14: pure weighted-grade calculation shared by overview and course gradebook.
   Never rewrites any assignment or infers arbitrary categories from PDF text. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.LifeHubGradeEngine=api})(typeof window!=='undefined'?window:undefined,function(){
  'use strict';
  const norm=v=>String(v||'').normalize('NFKC').toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ');
  function categoryFor(task,categories){
    const raw=norm(task.gradeCategory);if(!raw)return null;
    const exact=categories.filter(c=>norm(c.name)===raw);
    if(exact.length===1)return exact[0];
    // Only safe label variants (e.g. "Homework" and "Homework Assignments") qualify.
    const strip=v=>norm(v).replace(/\b(assignments?|activities|category)\b/g,'').replace(/\s+/g,' ').trim();
    const possible=categories.filter(c=>strip(c.name)===strip(raw));
    return possible.length===1?possible[0]:null;
  }
  function calculate(state,course){
    const categories=Array.isArray(course.gradeCategories)?course.gradeCategories:[];
    const scored=(state.tasks||[]).filter(t=>t.courseId===course.id&&(t.status!=='Archived'||t.gradeIncludeArchived===true)&&t.pointsEarned!==''&&t.pointsEarned!==null&&t.pointsEarned!==undefined&&Number.isFinite(Number(t.pointsEarned))&&Number.isFinite(Number(t.pointsPossible))&&Number(t.pointsPossible)>0);
    const linked=new Map(categories.map(c=>[c,[]]));const unmatched=[];
    for(const task of scored){const cat=categoryFor(task,categories);if(cat)linked.get(cat).push(task);else unmatched.push(task)}
    const stats=categories.map(cat=>{const items=linked.get(cat)||[],earned=items.reduce((s,t)=>s+Number(t.pointsEarned),0),possible=items.reduce((s,t)=>s+Number(t.pointsPossible),0),avg=possible>0?100*earned/possible:null,weight=Number(cat.weight)||0;return {...cat,count:items.length,avg,contrib:avg===null?0:avg*weight/100};});
    const graded=stats.filter(x=>x.avg!==null&&Number(x.weight)>0),usedWeight=graded.reduce((s,x)=>s+Number(x.weight),0),raw=graded.reduce((s,x)=>s+x.contrib,0);
    const fallbackEarned=scored.reduce((s,t)=>s+Number(t.pointsEarned),0),fallbackPossible=scored.reduce((s,t)=>s+Number(t.pointsPossible),0);
    const unweighted=fallbackPossible?fallbackEarned/fallbackPossible*100:null;
    return {stats,usedWeight,raw,current:usedWeight>0?raw/usedWeight*100:null,unweighted:categories.length===0?unweighted:null,unmatched,scoredCount:scored.length,matchedCount:scored.length-unmatched.length,weightTotal:categories.reduce((s,c)=>s+(Number(c.weight)||0),0)};
  }
  return {calculate,categoryFor,norm};
});
