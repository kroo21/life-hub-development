'use strict';
const spaces=Object.freeze(['school','personal','professional','kitchen','finance','content','reading']);
function onboarding(input={}) {
 if(!input||typeof input!=='object'||Array.isArray(input))throw new TypeError('Invalid preferences');
 const selected=Array.isArray(input.spaces)?input.spaces:[];
 const timeZone=typeof input.timeZone==='string'?input.timeZone:'UTC';
 new Intl.DateTimeFormat('en-US',{timeZone});
 return {spaces:spaces.filter(s=>selected.includes(s)),timeZone,completed:true};
}
function emptyWorkspace(){return {schema:1,preferences:{spaces:[],timeZone:'UTC',completed:false},records:[]};}
function accountKey(subject){if(typeof subject!=='string'||!/^[a-zA-Z0-9_-]{1,128}$/.test(subject))throw new TypeError('Invalid account');return 'consumer/'+subject+'/';}
function attachmentKey(subject,id){if(typeof id!=='string'||!/^[a-zA-Z0-9_-]{1,128}$/.test(id))throw new TypeError('Invalid attachment');return accountKey(subject)+'attachments/'+id;}
module.exports={spaces,onboarding,emptyWorkspace,accountKey,attachmentKey};
