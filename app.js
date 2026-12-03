'use strict';
const $=id=>document.getElementById(id);
const getPace=(pace,seconds)=>+pace>2?+pace:Math.ceil(seconds*+pace);
const fragments=(value,id)=>{
 let count=0;return value.split('*').flatMap((chunk,part)=>chunk.split(/(\p{L}[\p{L}\p{M}\p{N}]*(?:[’'-][\p{L}\p{M}\p{N}]+)*|\p{N}+(?:[.,]\p{N}+)*)/gu).map((s,i)=>i%2?{s,id:id+'-'+count++,key:part%2===1}:{s}));
};
const tally=(tokens,chosen)=>{
 const all=tokens.filter(x=>x.id), total=all.filter(x=>x.key).length, hit=all.filter(x=>x.key&&chosen.has(x.id)).length, extra=all.filter(x=>!x.key&&chosen.has(x.id)).length;
 return {total,hit,extra,miss:total-hit,pct:total?Math.round(hit/total*100):0};
};
const format=seconds=>String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
if(typeof module!=='undefined')module.exports={getPace,fragments,tally,format};
if(typeof document!=='undefined'){
const storeKey='ielts-stem-sprint-v1';
let log=[],mode='L',selected=BANK[0],phase='ready',limit=40,deadline=0,tick=null,chosen=new Set(),elapsed=0,expired=false;
try {log=JSON.parse(localStorage.getItem(storeKey)||'[]');if(!Array.isArray(log))log=[]} catch {}
const create=(tag,cls,value)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(value!==undefined)e.textContent=value;return e};
const questions=()=>selected[7];
const source=()=>[...fragments(selected[5],'rule'),...(selected[8]?fragments(selected[8],'options'):[]),...questions().flatMap((row,i)=>fragments(row[0],'q'+i))];
function showClock(seconds){$('timer').textContent=format(seconds);$('timer').classList.toggle('danger',seconds<=10&&(phase==='active'||expired));}
function controls(){
 const active=phase==='active',review=phase==='review';
 $('listening').disabled=$('reading').disabled=$('sets').disabled=$('pace').disabled=active;
 $('start').hidden=phase!=='ready';$('submit').hidden=!active;$('next').hidden=$('restart').hidden=!review;
 $('timerLabel').textContent=active?`已圈 ${chosen.size} 个词`:review?(expired?'时间到 · 已自动交卷':'已交卷'):'开始前不显示题干';
}
function chips(){
 for(const [id,on] of [['listening',mode==='L'],['reading',mode==='R']]){
  $(id).classList.toggle('active',on);$(id).setAttribute('aria-pressed',String(on));
 }
 $('sets').replaceChildren(...BANK.filter(x=>x[1]===mode).map(x=>{const o=create('option','',x[0]+' · '+x[3]+' | '+x[2]);o.value=x[0];o.selected=x===selected;return o}));
}
function reset(){clearInterval(tick);phase='ready';chosen=new Set();expired=false;limit=getPace($('pace').value,selected[4]);showClock(limit);controls();render();}
function setMode(m){if(phase==='active')return;if(m!==mode){mode=m;selected=BANK.find(x=>x[1]===m);chips();reset();}}
function lines(text,id){
 const area=create('div');let line=create('div','line');area.append(line);
 for(const token of fragments(text,id)){
  if(!token.id){const parts=token.s.split('\n');parts.forEach((p,i)=>{if(i){line=create('div','line');area.append(line)}line.append(document.createTextNode(p))});continue;}
  if(phase==='active'){
   const button=create('button','word',token.s);button.type='button';button.setAttribute('aria-pressed',String(chosen.has(token.id)));
   button.onclick=()=>{if(phase!=='active')return;if(Date.now()>=deadline){finish(true);return}if(chosen.has(token.id))chosen.delete(token.id);else chosen.add(token.id);button.setAttribute('aria-pressed',String(chosen.has(token.id)));controls()};
   line.append(button);
  }else{
   const marking=chosen.has(token.id)?(token.key?'hit':'extra'):(token.key?'miss':'');
   if(marking)line.append(create('span','review-word '+marking,token.s));else line.append(document.createTextNode(token.s));
  }
 }
 return area;
}
function render(){
 const w=$('work');w.replaceChildren();
 $('results').hidden=phase!=='review';
 if(phase==='ready'){
  const pre=create('div','startbox');pre.append(create('div','tag',selected[2]),create('h2','',selected[3]),create('p','muted',`${questions().length} 道题 · 建议 ${selected[4]} 秒。点「开始计时」后展开整组题目。`));w.append(pre);return;
 }
 const p=create('div','prompt');const h=create('h2','',selected[6]);p.append(create('div','kicker',selected[2]),h);
 const ins=create('div','instruction');ins.append(lines(selected[5],'rule'));p.append(ins);
 if(selected[8]){const options=create('div','options');options.append(lines(selected[8],'options'));p.append(options)}
 questions().forEach((q,i)=>{
  const field=create('div','question'),body=lines(q[0],'q'+i);
  if(phase==='review')body.append(create('p','reason',q[1]));
  field.append(create('span','num',String(i+1)),body);p.append(field);
 });w.append(p);
 if(phase==='review'){
  const s=tally(source(),chosen),result=$('results');result.replaceChildren();const box=create('div','results');
  box.append(create('h2','',expired?'时间到，看看漏了什么':'本组复盘'));
  const stats=create('div','stats');
  for(const entry of [`覆盖 ${s.hit}/${s.total}（${s.pct}%）`,`漏圈 ${s.miss}`,`额外标记 ${s.extra}`,`用时 ${elapsed}/${limit} 秒`])stats.append(create('b','',entry));
  box.append(stats);
  const legend=create('div','legend');for(const [cl,t] of [['hit','圈中'],['miss','参考重点未圈'],['extra','其他标记']])legend.append(create('span',cl,t));
  box.append(legend,create('p','muted footnote','按词统计。参考圈法不是唯一答案；额外标记不一定错。往下看每题提示。'));result.append(box);
 }
}
function paintLog(){
 const area=$('history');area.replaceChildren();
 if(!log.length){area.append('还没有记录。');return}
 const list=create('ul','hist');
 for(const x of log.slice(0,5)){if(!x||typeof x!=='object')continue;list.append(create('li','',`${x.id} · ${x.seconds} 秒 · 覆盖 ${x.pct}%`));}
 area.append(list,create('p','footnote',`共保留 ${log.length} 次（最多 60 次）`));
}
function start(){
 if(phase!=='ready')return;
 phase='active';deadline=Date.now()+limit*1000;showClock(limit);controls();render();
 $('announce').textContent=`计时开始，限时 ${limit} 秒。`;$('submit').focus({preventScroll:true});
 tick=setInterval(()=>{const left=deadline-Date.now();if(left<=0)finish(true);else showClock(Math.ceil(left/1000))},125);
}
function finish(auto){
 if(phase!=='active')return;
 expired=auto||Date.now()>=deadline;elapsed=expired?limit:Math.min(limit,Math.ceil((Date.now()-(deadline-limit*1000))/1000));
 clearInterval(tick);phase='review';showClock(Math.max(0,limit-elapsed));controls();render();
 const s=tally(source(),chosen);log.unshift({id:selected[0],seconds:elapsed,pct:s.pct});log=log.slice(0,60);
 try{localStorage.setItem(storeKey,JSON.stringify(log));}catch{$('storageNote').textContent='浏览器不允许保存；关闭页面后记录会消失。'}
 paintLog();$('announce').textContent=`已交卷，覆盖 ${s.pct}%，漏圈 ${s.miss} 个参考词。`;
 $('results').scrollIntoView({block:'nearest'});
}
$('listening').onclick=()=>setMode('L');$('reading').onclick=()=>setMode('R');$('sets').onchange=()=>{selected=BANK.find(x=>x[0]===$('sets').value);reset()};$('pace').onchange=reset;
$('start').onclick=start;$('submit').onclick=()=>finish(false);$('restart').onclick=()=>{reset();$('start').focus()};
$('next').onclick=()=>{selected=BANK[(BANK.indexOf(selected)+1)%BANK.length];mode=selected[1];chips();reset();$('start').focus()};
$('bankCount').textContent=String(BANK.reduce((sum,x)=>sum+x[7].length,0));
chips();reset();paintLog();
}
