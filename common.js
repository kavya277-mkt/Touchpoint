const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)], esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;').replaceAll('>','&gt;')
const fmt=(x,d=2)=>x==null?'—':x.toLocaleString('en-US',{maximumFractionDigits:d}), cash=x=>x==null?'—':(cfg.currency==='USD'?'$':cfg.currency+' ')+fmt(x), ratio=(x,y)=>y&&x!=null?x/y:null, multiple=x=>x==null?'—':fmt(x)+'×', sum=(a,f)=>a.reduce((s,r)=>s+f(r),0)
const select=(id,label,list,value)=>`<select aria-label="${label}" id="${id}">${list.map(x=>`<option ${x===value?'selected':''}>${esc(x)}</option>`).join('')}</select>`
const table=(heads,rows)=>'<div class=scroll tabindex=0 role=region aria-label="Scrollable table"><table><thead><tr>'+heads.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
function check(ok,msg){if(!ok)throw Error(msg)}
function number(s,label,int=false){
 check(/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(s),label+' needs a nonnegative number')
 let n=Number(s.replaceAll(',',''))
 check(n<=1e12&&(!int||Number.isInteger(n)),label+' out of range or fractional count')
 return n
}
const key=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
function csv(text,anchor){
 let lines=text.replace(/^\uFEFF/,'').split(/\r\n?|\n/),start=lines.findIndex(l=>l.split(/[,;\t]/).some(c=>anchor.map(key).includes(key(c))))
 check(start>=0,'Missing header. Expected '+anchor.join(' or '))
 let sep=['\t',';',','].find(c=>lines[start].includes(c)),rows=[],row=[],s='',quoted=false,end=false
 check(sep,'Use commas, tabs or semicolons')
 let src=lines.slice(start).join('\n')+'\n'
 for(let i=0;i<src.length;i++){
  let c=src[i]
  if(quoted){if(c!=='"')s+=c;else if(src[i+1]==='"'){s+=c;i++}else{quoted=false;end=true}}
  else if(c===sep||c==='\n'){row.push(s.trim());s='';end=false;if(c==='\n'){if(row.some(Boolean))rows.push(row);row=[]}}
  else if(c==='"'&&!s&&!end)quoted=true
  else{check(!end&&c!=='"','Malformed quotes near record '+(rows.length+1));s+=c}
 }
 check(!quoted,'Unclosed quoted field')
 let heads=rows.shift().map(key)
 check(new Set(heads).size===heads.length&&!heads.includes(''),'Duplicate or blank headers')
 check(rows.length,'No data records')
 return rows.map((r,i)=>{
 let at='Record '+(i+1)+': '
 check(r.length===heads.length,at+'wrong column count')
 let obj=Object.fromEntries(heads.map((h,j)=>[h,r[j]]))
 return (names,kind='text')=>{
 let v=names.split('|').map(key).filter(n=>Object.hasOwn(obj,n)).map(n=>obj[n])[0]
 if(kind==='optional')return v||''
 check(v,at+'missing '+names)
 if(kind==='date')return date(v,at);return kind==='text'?v:number(kind==='money'?v.replace(/^\$/,''):v,at+names,kind==='count')
 }
 })
}
async function read(id){
 let f=$('#'+id).files[0];check(f,'Choose a CSV file');check(f.size<=5000000,'Maximum file size is 5 MB')
 let a=await f.arrayBuffer(),u=new Uint8Array(a)
 return new TextDecoder(u[0]===255?'utf-16le':'utf-8',{fatal:true}).decode(a)
}
function modal(html){$('#error').textContent='';$('article').innerHTML=html;$('dialog').showModal()}
$('#closeBtn').onclick=()=>$('dialog').close()
$('#reset').onclick=()=>location.reload()
function importer(schema,fields,handle){
 modal('<h2>Import data</h2><p>Processed in this tab only. Reload to clear. Use '+cfg.currency+', dot decimals and whole counts. UTF-8 or BOM UTF-16LE, comma, semicolon or tab. 5 MB per file.</p>'+schema+fields+'<p>Invalid records reject the entire import. Record numbers exclude the header and blank rows.</p><button id=apply class=primary>Load data</button>')
 $('#apply').onclick=async()=>{try{await handle();$('dialog').close();render();$('#live').textContent='Import complete'}catch(e){$('#error').textContent=e.message}}
}
function draw(html){
 let id=document.activeElement.id
 $('main').innerHTML=html
 if(id)document.getElementById(id)?.focus({preventScroll:true})
}
const product=document.title.split(' ')[0],ad=product==='AdLens'
const schema={
 currency:['Currency label (no conversion)',['USD','INR','EUR','GBP','CAD','AUD','SGD']],
 ...(ad?{
 minimum:['Minimum spend to flag',0,0,1e9],
 fatigue:['CTR decline threshold (%)',20,1,100],
 pipeline:['Pipeline stages',['All qualified','Open and won','Open only']],
 campaign:['Campaign header','Campaign Name'],spend:['Spend header','Total Spent'],leads:['Leads header','Leads'],date:['Date header','Date'],amount:['Amount header','Amount'],stage:['Stage header','Stage'],opp:['Opportunity header','Opportunity ID'],
 won:['Won stages, comma separated','Won, Closed Won'],lost:['Lost stages, comma separated','Lost, Closed Lost'],open:['Open stages, comma separated','Open']
 }:{
 half:['Decay half-life in days',7,1,3650],u:['U-shaped share per endpoint (%)',40,1,50],w:['W-shaped share per milestone (%)',30,1,33],
 journey:['Journey ID header','Journey ID'],channel:['Channel header','Channel'],value:['Deal value header','Deal Value'],cost:['Cost header','Cost'],cycle:['Cycle length header','Cycle Days'],day:['Day header','Day']
 })
}
let cfg=Object.fromEntries(Object.entries(schema).map(([k,[,v]])=>[k,Array.isArray(v)?v[0]:v]))
const stages=(o,k)=>o[k].toLowerCase().split(',').map(x=>x.trim())
function validate(o){
 check(o&&Object.keys(o).sort().join('|')===Object.keys(schema).sort().join('|'),'Missing or unexpected settings')
 for(let [k,[label,d,min,max]] of Object.entries(schema)){
 let v=o[k]
 check(Array.isArray(d)?d.includes(v):typeof d==='number'?Number.isInteger(v)&&v>=min&&v<=max:typeof v==='string'&&v.length<=150&&key(v)&&!/[<>\x00-\x1f|]/.test(v),'Invalid '+label)
 }
 if(ad){let labels=['won','lost','open'].flatMap(k=>stages(o,k));check(!labels.includes('')&&new Set(labels).size===labels.length,'Stage names must be unique and nonempty')}
 let headers=Object.keys(schema).filter(k=>schema[k][0].endsWith('header')).map(k=>key(o[k]))
 check(new Set(headers).size===headers.length,'Headers must be distinct')
 return o
}
function settings(){
 modal('<h2>Workflow settings</h2><p>Tab only. Apply to recalculate. Header and stage mappings affect future CSV imports only. Set currency before loading data. Amounts are never converted.</p><div class=grid>'+Object.entries(schema).map(([k,[label,d,min,max]])=>'<label>'+label+(Array.isArray(d)?select('cfg'+k,label,d,cfg[k]):'<input autocomplete=off id=cfg'+k+' value="'+esc(cfg[k])+'" '+(min!=null?'type=number min='+min+' max='+max:'maxlength=150')+'>')+'</label>').join('')+'</div><div class=row><button class=primary id=save>Apply settings</button><button id=out>Export settings JSON</button></div><p>Export includes the fields shown above only. Review company labels before sharing. Import applies a matching settings file immediately.</p><label>Import settings JSON<input type=file id=infile accept=".json"></label>')
 function collect(){return validate(Object.fromEntries(Object.keys(schema).map(k=>{let el=$('#cfg'+k);return [k,el.type==='number'?el.valueAsNumber:el.value.trim()]})))}
 function apply(o){check(demo||o.currency===cfg.currency,'Reset demo before changing currency with imported records');cfg=o;$('dialog').close();render();$('#live').textContent='Workflow settings applied'}
 const attempt=f=>async()=>{try{$('#error').textContent='';await f()}catch(e){$('#error').textContent=e.message}}
 $('#save').onclick=attempt(()=>apply(collect()))
 $('#out').onclick=attempt(()=>{
 let link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([JSON.stringify({product,version:1,settings:collect()},null,2)],{type:'application/json'}));link.download=product+'-settings.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000)
 })
 $('#infile').onchange=attempt(async()=>{
 let file=$('#infile').files[0];check(file&&file.size<=16384,'Choose settings JSON up to 16 KB')
 let data;try{data=JSON.parse(await file.text())}catch{throw Error('Invalid JSON file')}check(data?.product===product&&data.version===1&&Object.keys(data).length===3,'Wrong product or settings version')
 apply(validate(data.settings))
 })
}
$('#settings').onclick=settings
