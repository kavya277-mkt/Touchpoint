$('#brand').innerHTML='<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="3"><path d="M6 26Q6 16 17 17T30 6"/><circle cx="6" cy="28" r="4"/><circle cx="18" cy="17" r="4"/><circle cx="30" cy="6" r="4"/></svg>Touchpoint'
const models=['First-touch','Last-touch','Linear','Time decay','U-shaped','W-shaped','Custom weighted']
const notes=[
'All credit goes to discovery. Later persuasion disappears.',
'All credit goes to the final interaction. This can overvalue closing channels.',
'Each interaction gets the same share. Repeated touches can inflate credit.',
'Credit halves every 7 days back from close. Long awareness phases lose weight.',
'40% each to first and last, 20% shared inside. Two touches split evenly. Middle steps may be undervalued.',
'30% each to first, milestone and last, 10% shared elsewhere. With three touches use thirds, with fewer split evenly. The interior milestone is a proxy for qualification and can bias results.',
'Weights are relative per touch. Zero excludes a touch. All zero falls back to equal credit. Subjective weights can reproduce assumptions.'
]
function credit(j,m){
 let a=j.steps,n=a.length,h=j.mid
 let w=a.map((x,i)=>{
 let edge=!i||i===n-1
 switch(m){
 case 'First-touch':return +!i
 case 'Last-touch':return +(i===n-1)
 case 'Time decay':return 2**((x.day-a[n-1].day)/cfg.half)
 case 'U-shaped':return n<=2?1:edge?cfg.u/100:(1-2*cfg.u/100)/(n-2)
 case 'W-shaped':return n<=3?1:edge||i===h?cfg.w/100:(1-3*cfg.w/100)/(n-3)
 case 'Custom weighted':return x.weight
 default:return 1
 }
 })
 let total=sum(w,x=>x)
 return w.map(x=>j.value*(total?x/total:1/n))
}
const presets={
 'B2B SaaS':[30000,30,['LinkedIn Ad','Organic Search','Ebook Download','Email Campaign','Webinar','Sales Demo'],[1,5,8,14,21,30],[1400,450,380,220,800,1200]],
 'E-commerce':[280,7,['Paid Social','Organic Search','Paid Social','Email'],[1,2,5,7],[23,7,14,4]],
 'Enterprise':[180000,150,['Conference','LinkedIn Ad','Case study','Workshop','Sales Demo','Procurement'],[1,24,53,80,111,142],[6000,2800,700,5200,2900,1800]]
}
let journeys,index=0,demo=true,left=models[2],right=models[4],page='Simulator',scenario='B2B SaaS'
function load(name){
 scenario=name;let [value,cycle,channels,days,costs]=presets[name]
 journeys=[{id:name,value,cycle,mid:Math.floor((channels.length-1)/2),steps:channels.map((name,i)=>({name,day:days[i],cost:costs[i],weight:1}))}];index=0;demo=true
}
load(scenario)
function parseJourneys(s){
 let map=new Map()
 csv(s,[cfg.journey,'journeyid']).forEach((g,i)=>{
 let id=g(cfg.journey+'|Journey ID'),day=g(cfg.day+'|Day','count'),cycle=g(cfg.cycle+'|Cycle Days','count'),value=g(cfg.value+'|Deal Value','money'),name=g(cfg.channel+'|Channel'),cost=g(cfg.cost+'|Cost','money')
 check(day>=1&&day<=cycle&&cycle<=36500,'Record '+(i+1)+' needs 1 ≤ Day ≤ Cycle Days ≤ 36500')
 if(!map.has(id))map.set(id,{id,cycle,value,steps:[]})
 let j=map.get(id);check(j.cycle===cycle&&j.value===value,'Inconsistent deal or cycle at record '+(i+1))
 j.steps.push({name,day,cost,weight:1})
 })
 return [...map.values()].map(j=>({...j,steps:j.steps.sort((a,b)=>a.day-b.day),mid:Math.floor((j.steps.length-1)/2)}))
}
$('#upload').onclick=()=>importer('<p>One row per interaction. Required columns <b>Journey ID, Channel, Day, Cycle Days, Deal Value, Cost</b>. Repeat the same cycle and deal value for each ID. Day starts at 1 and cannot exceed close (max 36500). Ties keep file order. Cost is allocated per touch, never repeat a whole campaign budget. Zero is allowed. Import replaces the current scenario.</p>','<label>Journey CSV<input type=file id=file></label>',async()=>{journeys=parseJourneys(await read('file'));index=0;demo=false;page='Simulator'})
function aggregate(list){
 let map=new Map()
 for(let j of list){
 let a=credit(j,left),b=credit(j,right)
 j.steps.forEach((x,i)=>{
 if(!map.has(x.name))map.set(x.name,{name:x.name,a:0,b:0,cost:0,count:0})
 let r=map.get(x.name);r.a+=a[i];r.b+=b[i];r.cost+=x.cost;r.count++
 })
 }
 return [...map.values()]
}
const pages=['Simulator','All journeys','Budget','Model guide']
$('nav').innerHTML=pages.map(t=>'<button>'+t+'</button>').join('')
all('nav button').forEach(b=>b.onclick=()=>{page=b.textContent;render()})
function field(label,id,v,type='number',attrs='min=0 max=1000000000000 step=any'){
 return `<label>${label}<input autocomplete=off id="${id}" type=${type} required value="${esc(v)}" ${attrs}></label>`
}
function action(id,fn){
 let el=$('#'+id)
 if(el)el.onchange=()=>{
 if(!el.checkValidity()||!el.value.trim()){el.reportValidity();return}
 fn(el.value);render();$('#live').textContent='Updated '+(el.getAttribute('aria-label')||el.parentElement.firstChild.textContent)
 }
}
function render(){
 notes[3]='Credit halves every '+cfg.half+' days back from close. Long awareness phases lose weight.';notes[4]=cfg.u+'% each to first and last, '+(100-2*cfg.u)+'% shared inside. Two split evenly. Middle touches can be undervalued.';notes[5]=cfg.w+'% each to first, milestone and last, '+(100-3*cfg.w)+'% shared elsewhere. Three or fewer split evenly. A proxy milestone can bias results.'
 all('nav button').forEach(b=>b.textContent===page?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'))
 $('#status').textContent=demo?'Synthetic demo':'Local data'
 let j=journeys[index],a=j.steps,n=a.length,sim=page===pages[0],list=sim?[j]:journeys,rows=aggregate(list),total=sum(list,x=>x.value),cost=sum(rows,x=>x.cost),values=credit(j,left)
 let html=`<div class=row><div><small>ATTRIBUTION LAB &nbsp; / &nbsp; ${cfg.currency}</small><h1>${sim?'Attribution simulator':page}</h1></div><div class="row push">${demo?select('preset','Scenario',Object.keys(presets),scenario):sim?select('journey','Select journey',journeys.map(x=>x.id),j.id):''}</div></div><p>Credit describes how a model divides revenue. It cannot tell you which interactions caused the sale.</p>`
 if(page==='Model guide'){
 draw(html+'<div class=grid>'+models.map((m,i)=>'<section><h2>'+m+'</h2><p>'+notes[i]+'</p></section>').join('')+'</div><p>One touch receives 100% in all models. Time decay normalizes weights across touches, so moving close alone has no effect. Test incrementality with a controlled holdout.</p>');action('preset',load);return
 }
 if(sim){
 html+=`<section><div class=row><h2>Customer journey</h2><span class=tag>${n} touches</span><div class="push row">${field('Deal value ('+cfg.currency+')','deal',j.value)}${field('Sales cycle (days)','cycle',j.cycle,'number','min=1 max=36500')}<button id=add>＋ Add touch</button></div></div><p>Drag or use arrows to swap channels between day slots. Amounts show ${left} credit.</p><div class=journey>${a.map((x,i)=>`<div class=step draggable=true data-i="${i}" style="--tone:${['#beacff','#78cdfb','#75e0ce','#ffbe84','#ef9bcf','#b6baff'][i%6]}"><small>⠿ &nbsp; Day ${x.day} &nbsp; · &nbsp; ${i+1}</small><h3>${esc(x.name)}</h3><strong>${cash(values[i])}</strong><div class=row style="margin-top:12px">${['←','→','×'].map((v,k)=>`<button id="op${i}_${k}" aria-label="${['Earlier','Later','Remove'][k]} touch ${i+1}" ${(!k&&!i||k===1&&i===n-1||k===2&&n===1)?'disabled':''}>${v}</button>`).join('')}</div><details id=d${i}><summary>Edit touch ${i+1}</summary>${field('Channel','name'+i,x.name,'text','maxlength=120')}${field('Day','day'+i,x.day,'number','min=1 max='+j.cycle)}${field('Cost ('+cfg.currency+')','cost'+i,x.cost)}${field('Custom weight','weight'+i,x.weight)}</details></div>`).join('')}<div class=step style="--tone:var(--b)"><small>Day ${j.cycle}</small><h3>Closed won</h3><strong>${cash(j.value)}</strong></div></div></section>`
 }
 let max=rows.reduce((m,r)=>Math.max(m,r.a,r.b),1)
 html+=`<section><div class=row><h2>Channel credit</h2><span class=tag>${list.length} journey(s) · ${cash(total)}</span><div class="push row">${select('left','Primary model',models,left)}<span>vs</span>${select('right','Comparison model',models,right)}</div></div>
 <div class=split style="grid-template-columns:repeat(auto-fit,minmax(min(270px,100%),1fr))">${[left,right].map((m,i)=>`<div><strong style="color:var(--${i?'b':'a'})">● &nbsp;${m}</strong><p>${notes[models.indexOf(m)]}</p></div>`).join('')}</div>
 ${sim&&n>2&&(left===models[5]||right===models[5])?'<label>W-shaped milestone slot'+select('mid','Milestone',a.slice(1,-1).map((x,i)=>(i+2)+' · '+x.name),(j.mid+1)+' · '+a[j.mid].name)+'</label>':''}
 <div class=bars><small>Inspect channel</small><b>${left}</b><strong style="color:var(--b)">${right}</strong>${rows.map((r,i)=>'<button id=bar'+i+'>'+esc(r.name)+'</button>'+['a','b'].map(k=>`<div>${cash(r[k])}<div class=bar><i style="width:${100*r[k]/max}%;background:var(--${k})"></i></div></div>`).join('')).join('')}</div>
 <details ${sim?'':'open'}><summary>Attributed ROAS · ${cash(cost)} total cost</summary><p>Attributed revenue divided by allocated channel cost. — means zero cost. Repeated names combine. Display rounding may affect totals.</p>${table(['Channel','Cost',left+' ROAS',right+' ROAS'],rows.map(r=>[esc(r.name),cash(r.cost),multiple(ratio(r.a,r.cost)),multiple(ratio(r.b,r.cost))]))}</details></section>`
 if(page==='Budget'){
 let paid=rows.filter(r=>r.cost)
 html+='<section><h2>Budget transfer · All journeys</h2><p>Non-causal illustration. Applies constant attributed ROAS to changed spend. Ignores saturation, interactions and incremental lift.</p>'+(paid.length<2?'Two channels with cost required.':'<div class=row>'+['From','To'].map((k,i)=>'<label>'+k+select(k,k,paid.map(r=>r.name),paid[i].name)+'</label>').join('')+'</div><label>Transfer percentage<input type=range id=share value=25></label><div id=result aria-live=polite></div>')+'</section>'
 }
 let open=all('details[open]').map(x=>x.id).filter(Boolean)
 draw(html)
 open.forEach(id=>{if($('#'+id))$('#'+id).open=true})
 action('preset',load);action('journey',v=>index=journeys.findIndex(x=>x.id===v));action('left',v=>left=v);action('right',v=>right=v);action('mid',v=>j.mid=parseInt(v)-1)
 rows.forEach((r,i)=>$('#bar'+i).onclick=()=>modal('<h2>'+esc(r.name)+'</h2><p>'+r.count+' interactions · '+cash(r.cost)+' cost</p>'+[left,right].map((m,k)=>{let v=k?r.b:r.a;return '<p>'+m+' · '+cash(v)+' · '+(total?fmt(v*100/total)+'%':'—')+' · ROAS '+multiple(ratio(v,r.cost))+'</p>'}).join('')))
 if($('#share')){
 let update=()=>{
 let [f,t]=['From','To'].map(k=>rows.find(x=>x.name===$('#'+k).value)),pct=+$('#share').value,m=f.cost*pct/100
 $('#result').innerHTML=f===t?'Choose different channels':`<p>${pct}% · ${cash(m)} moved · Total cost remains ${cash(cost)}</p>`+table(['Model','Baseline','Modeled revenue'],[left,right].map((v,i)=>{let k=i?'b':'a';return [v,cash(total),cash(total+m*(t[k]/t.cost-f[k]/f.cost))]}))
 };['From','To','share'].forEach(k=>$('#'+k).oninput=update);update()
 }
 if(!sim)return
 action('deal',v=>j.value=+v)
 action('cycle',v=>{a.forEach(x=>x.day=1+Math.round((x.day-1)*(v-1)/Math.max(1,j.cycle-1)));j.cycle=+v})
 $('#add').onclick=()=>{a.push({name:'New channel',day:j.cycle,cost:0,weight:1});if(n===2)j.mid=1;render();$('#d'+n).open=true;$('#name'+n).select()}
 function swap(i,k){
 let d=a[i].day;a[i].day=a[k].day;a[k].day=d;[a[i],a[k]]=[a[k],a[i]];render();$('#live').textContent='Moved to touch '+(k+1);$('#d'+k+' summary').focus()
 }
 let drag
 all('.step[draggable]').forEach((el,i)=>{
 el.ondragstart=e=>{drag=i;e.dataTransfer.setData('text/plain',String(i))}
 el.ondragover=e=>e.preventDefault();el.ondrop=e=>{e.preventDefault();if(drag!=null)swap(drag,i)};el.ondragend=()=>drag=null
 ;['day','name','cost','weight'].forEach(k=>action(k+i,v=>{a[i][k]=k==='name'?v.trim():+v;if(k==='day')a.sort((x,y)=>x.day-y.day)}))
 $('#op'+i+'_0').onclick=()=>swap(i,i-1);$('#op'+i+'_1').onclick=()=>swap(i,i+1)
 $('#op'+i+'_2').onclick=()=>{a.splice(i,1);j.mid=Math.max(0,Math.min(j.mid,n-3));render();$('#add').focus()}
 })
}
render()
