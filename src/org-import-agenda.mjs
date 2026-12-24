/* Source-grounded meeting and agenda readout for Organizations import.
   An agenda is valuable even when there are no actionable tasks. Never turn
   agenda topics into completed decisions, legislation or assigned tasks. */
import {norm,verifiedExcerpt} from './org-import-core.mjs';
const take=(v,n=240)=>String(v??'').trim().slice(0,n);
const keep=a=>Array.isArray(a)?a:[];
const months={january:1,february:2,march:3,april:4,may:5,june:6,july:7,august:8,september:9,october:10,november:11,december:12,jan:1,feb:2,mar:3,apr:4,jun:6,jul:7,aug:8,sep:9,sept:9,oct:10,nov:11,dec:12};
const iso=(y,m,d)=>{
 const v=String(y).padStart(4,'0')+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(v))return '';
 const check=new Date(v+'T12:00:00Z');return !Number.isNaN(check.getTime())&&check.toISOString().slice(0,10)===v?v:'';
};
export function documentDates(source){
 const text=String(source||''),out=new Set();
 for(const x of text.matchAll(/\b(20\d{2})[-/.](0?[1-9]|1[0-2])[-/.](0?[1-9]|[12]\d|3[01])\b/g))out.add(iso(x[1],x[2],x[3]));
 for(const x of text.matchAll(/\b(0?[1-9]|1[0-2])[-/.](0?[1-9]|[12]\d|3[01])[-/.](20\d{2})\b/g))out.add(iso(x[3],x[1],x[2]));
 for(const x of text.matchAll(/\b(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[.,]?\s+([0-3]?\d)(?:st|nd|rd|th)?,?\s+(20\d{2})\b/gi))out.add(iso(x[3],months[x[1].toLowerCase()],x[2]));
 for(const x of text.matchAll(/\b([0-3]?\d)\s+(January|February|March|April|May|June|July|August|September|October|November|December)\s+(20\d{2})\b/gi))out.add(iso(x[3],months[x[2].toLowerCase()],x[1]));
 out.delete('');return [...out];
}
const cleaned=v=>take(v,240).replace(/^[#*\s\d:.)-]+/,'').replace(/\*+$/,'').trim();
function sourceLines(raw){
 const text=String(raw||'');
 let start=0;const lines=[];
 for(const part of text.split('\n')){
  const line=part.replace(/\r$/,'');lines.push({raw:line,trim:line.trim(),pos:start});
  start+=part.length+1;
 }
 return lines;
}
function lineQuote(source,lines,index){
 if(index<0||index>=lines.length)return '';
 const l=lines[index];
 let stop=l.pos+l.raw.length;
 if(l.raw.trim().length<18&&lines[index+1])stop=Math.min(source.length,lines[index+1].pos+lines[index+1].raw.length);
 return source.slice(l.pos,Math.min(stop,l.pos+360)).trim();
}
function headingMatches(line){
 const v=norm(line);
 return !!v&&(/(?:^| )general body meeting(?: |$)/.test(v)||/(?:^| )gbm(?: |$)/.test(v)||
   /(?:^| )meeting agenda(?: |$)/.test(v)||/(?:^| )senate agenda(?: |$)/.test(v)||
   /(?:^| )committee meeting(?: |$)/.test(v)||/(?:^| )meeting minutes(?: |$)/.test(v));
}
function deriveMeetingTitle(lines,model){
 const wanted=take(model?.title,240);
 if(wanted&&norm(wanted).length>=5&&lines.some(l=>norm(l.trim).includes(norm(wanted))))return wanted;
 const line=lines.find(l=>headingMatches(l.trim)&&l.trim.length<160);
 if(!line)return '';
 const value=cleaned(line.trim).replace(/\s*[-–—|]\s*\d.*$/,'').replace(/\s*\b(?:agenda|minutes)\b\s*$/i,'').trim();
 return value.length>=5?take(value,220):'';
}
function sourceQuoteForMeeting(source,lines,title){
 const match=lines.findIndex(l=>norm(l.trim).includes(norm(title))&&l.trim.length>5);
 if(match>=0)return lineQuote(source,lines,match);
 const at=lines.findIndex(l=>headingMatches(l.trim));return at<0?'':lineQuote(source,lines,at);
}
const cleanItemLine=raw=>cleaned(raw).replace(/\s{2,}/g,' ');
function agendaList(source,modelItems=[]){
 const lines=sourceLines(source),items=[],seen=new Set();
 const add=(title,quote)=>{
  const t=take(title,230),q=take(quote,420),k=norm(t);
  if(!k||k.length<4||seen.has(k)||!/[\p{L}]/u.test(t)||!verifiedExcerpt(source,q))return;
  if(/^(agenda|general body meeting|gbm|senate|page|date|time|location)$/i.test(t))return;
  seen.add(k);items.push({title:t,sourceQuote:q});
 };
 for(const item of keep(modelItems)){
  const q=take(item?.sourceQuote,420);
  if(verifiedExcerpt(source,q))add(take(item?.title,230)||q,q);
 }
 let isAgenda=false,scanned=0;
 for(let i=0;i<lines.length&&items.length<25;i++){
  const raw=lines[i].trim;
  if(/^(?:#{1,4}\s*)?(?:agenda|order of business|meeting agenda)\s*:?\s*$/i.test(raw)){isAgenda=true;scanned=0;continue}
  if(isAgenda)scanned++;
  if(isAgenda&&scanned>80)isAgenda=false;
  const numbered=raw.match(/^(?:[-*•]\s+|\(?\d{1,2}[.)]\s+|[IVX]{1,6}[.)]\s+)(.{5,180})$/i);
  const heading=isAgenda?raw.match(/^#{1,4}\s+(.{6,150})$/):null;
  const title=numbered?.[1]||heading?.[1]||'';
  if(!title)continue;
  const detail=cleanItemLine(title);
  const quote=lineQuote(source,lines,i);
  add(detail,quote);
 }
 return items.slice(0,25);
}
export function buildAgendaReadout({source,filename='',documentType='Other',meeting={},agendaItems=[],modelFindings=[]}={}){
 const content=String(source||''),lines=sourceLines(content);
 const name=take(filename,150),isAgenda=/\b(agenda|gbm|meeting|minutes|docket)\b/i.test(name.replace(/[_-]/g,' '))||
    /agenda|meeting|minutes|docket/i.test(documentType)||lines.some(l=>headingMatches(l.trim));
 const title=isAgenda?deriveMeetingTitle(lines,meeting):'';
 const quote=title?sourceQuoteForMeeting(content,lines,title):'';
 const evidence=verifiedExcerpt(content,quote);
 const dates=documentDates(content);
 const modelDate=take(meeting?.date,15);
 // Do not use a model-proposed date unless it actually appears in the document.
 const meetingDate=dates.includes(modelDate)?modelDate:dates.length===1?dates[0]:'';
 const time=take(meeting?.time,20),location=take(meeting?.location,180);
 const timeSupported=!!time&&norm(content).includes(norm(time));
 const locationSupported=!!location&&norm(content).includes(norm(location));
 const topics=isAgenda?agendaList(content,agendaItems):[];
 const result={
  sourceCharacters:content.length,sourceLines:lines.filter(l=>l.trim).length,
  meeting:title?{title,date:meetingDate,time:timeSupported?time:'',location:locationSupported?location:'',sourceQuote:evidence?quote:''}:null,
  agendaItems:topics,
  contentRecognized:!!title||topics.length>0,
  format:isAgenda?'meeting-related':'general'
 };
 let finding=null;
 // Source-supported planned meeting record, never an assertion that a vote passed.
 if(title&&evidence&&!keep(modelFindings).some(f=>f?.category==='meeting'&&verifiedExcerpt(content,f.sourceQuote))){
  const descriptions=['Planned meeting agenda. No discussion outcomes are implied.'];
  if(topics.length)descriptions.push('Agenda topics:\n'+topics.slice(0,20).map(x=>'- '+x.title).join('\n'));
  finding={category:'meeting',title,description:descriptions.join('\n\n'),date:meetingDate,time:timeSupported?time:'',location:locationSupported?location:'',sourceQuote:quote};
 }
 return {readout:result,meetingFinding:finding};
}
