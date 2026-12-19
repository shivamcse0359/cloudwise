import {TEMPLATES as T,RULES,CONFIG as C} from './config.js'
import {estimate} from './engine.js'
const $=id=>document.getElementById(id), put=(id,v)=>$(id).textContent=v,
 money=n=>'₹'+n.toLocaleString('en-IN',{maximumFractionDigits:2}),
 hour=i=>String(i).padStart(2,'0')+':00',
 escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'),
 table=(head,rows)=>'<table>'+[head,...rows].map((r,i)=>'<tr>'+r.map(v=>i?'<td>'+escape(v)+'</td>':'<th>'+escape(v)+'</th>').join('')+'</tr>').join('')+'</table>'
const icons='grid folder compare book rate chevron menu user refresh save sliders edit spark arrow cloud globe wallet download plus'.split(' ')
document.querySelectorAll('[data-icon]').forEach(e=>e.textContent=[...'▦▤⇄◫₹›☰◎↻⊞☷✎↗→☁⊕▣↓+'][icons.indexOf(e.dataset.icon)])
let traffic=T.erp.traffic,result,rows=[],signed=false,timer
function toast(s){put('toast',s);$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,4000)}
async function api(path,data,method=data?'POST':'GET'){
 const r=await fetch('/api/'+path,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
 const j=await r.json();if(!r.ok)throw Error(j.error);return j
}
window.onunhandledrejection=e=>toast(e.reason.message)
function graph(id,lines,colors,labels=true){
 const c=$(id),w=c.clientWidth,h=c.clientHeight;if(!w)return
 c.width=w*2;c.height=h*2
 const g=c.getContext('2d');g.scale(2,2)
 const max=Math.max(1,...lines.flat()),left=labels?38:1,bottom=h-(labels?20:2),x=i=>left+i*(w-left-12)/(lines[0].length-1),y=v=>bottom-v/max*(bottom-10)
 if(labels){
 g.font='10px Arial';g.fillStyle='#687970';g.strokeStyle='#e7ede9'
 for(let i=0;i<=4;i++){let v=max*i/4;g.fillText(Intl.NumberFormat('en',{notation:'compact'}).format(v),0,y(v)+3);g.beginPath();g.moveTo(left,y(v));g.lineTo(w,y(v));g.stroke()}
 for(let i=0;i<lines[0].length;i+=lines[0].length===24?4:12)g.fillText(i,x(i)-4,h-3)
 }
 lines.forEach((a,j)=>{g.beginPath();g.strokeStyle=colors[j];g.lineWidth=2.4
 a.forEach((v,i)=>{if(i&&id==='scalingChart')g.lineTo(x(i),y(a[i-1]));g.lineTo(x(i),y(v))});g.stroke()
 if(!labels){g.lineTo(x(23),bottom);g.lineTo(left,bottom);g.fillStyle='#35966c22';g.fill()}})
}
function preview(){graph('miniChart',[traffic],['#31946d'],false);put('trafficPeak',Math.max(...traffic)+' req/s peak')}
function simulation(){
 const s=$('simMode').value==='iaas'?result.simulator:result.paasSimulator
 put('peak',s.peak);put('waste',s.wastePercent+'%');put('savings',money(s.savings));put('breaches',s.breachHours.length)
 graph('scalingChart',[s.fixed,s.needed,s.active],['#526575','#219776','#e29d50'])
 put('breachNotice','Below target capacity at '+(s.breachHours.map(hour).join(', ')||'no hours')+'. Physical overload at '+(s.saturatedHours.map(hour).join(', ')||'no hours')+'. Savings include delayed capacity.')
 $('hoursTable').innerHTML=table(['Hour','Req/s','Needed','Active','Fixed','Target'],s.active.map((v,i)=>[hour(i),result.workload.traffic[i],s.needed[i],v,s.peak,v<s.needed[i]?'Breach':'Met']))
 $('scalingChart').onmousemove=e=>{let i=Math.min(23,Math.max(0,Math.round((e.offsetX-38)*23/(e.target.clientWidth-50))))
 let t=$('scalingTooltip');t.hidden=false;t.style.left=Math.max(0,Math.min(e.offsetX,e.target.clientWidth-190))+'px';t.style.top='20px';t.textContent=hour(i)+' · Need '+s.needed[i]+' · Active '+s.active[i]}
 $('scalingChart').onmouseleave=()=>$('scalingTooltip').hidden=true
}
function draw(){
 preview();simulation();graph('breakChart',['cloud','onprem'].map(k=>result.breakEven.curve.map(p=>p[k])),['#219776','#526575'])
}
function render(r){
 result=r
 for(const k in r.recommendation)put(k,r.recommendation[k])
 put('resultHeading',r.workload.name);put('resultState','Calculated');$('resultState').classList.remove('dirty')
 const low=r.options.find(o=>o.id===r.cheapest),max=Math.max(...r.options.map(o=>o.total))
 put('lowest',money(low.total));put('lowestLabel',low.label+' · lowest price across the five options. Check service fit separately.')
 $('costBars').innerHTML=r.options.map(o=>'<div class="cost-row"><div class="cost-name">'+o.label+(o===low?'<small>Lowest cost</small>':'')+'</div><div class="track">'+['compute','storage','transfer'].map(k=>'<div title="'+k+' '+money(o[k])+'" class="segment '+k+'" style="width:'+o[k]*100/max+'%"></div>').join('')+'</div><div class="cost-value">'+money(o.total)+'</div></div>').join('')
 $('costTable').innerHTML=table(['Service','Compute','Storage','Transfer','Total'],r.options.map(o=>[o.label,...[o.compute,o.storage,o.transfer,o.total].map(money)]))
 const m=r.mixedPlan
 $('mixedPlan').innerHTML='<div class="mixed-total">'+money(m.total)+'</div>'+table(['Component','Monthly'],[['Reserved × '+m.reservedInstances,money(m.reservedCompute)],['On-demand peaks',money(m.onDemandCompute)],['Storage + transfer',money(low.storage+low.transfer)]])+'<p class="note">Sized for planned hourly demand before delays.</p>'
 put('breakEvenText',r.breakEven.month?'On-premise catches up in month '+r.breakEven.month:'No crossover within 60 months')
 $('assumptions').innerHTML=r.assumptions.map(a=>'<li>'+escape(a)+'</li>').join('')
 draw()
}
const fields=['name','users','storageGB','transferGB','vmSize','osControl','campusData','readyMade','publicFacing','sharedInstitutions']
function read(){return {traffic,...Object.fromEntries(fields.map(k=>[k,$(k).type==='checkbox'?$(k).checked:$(k).value]))}}
function dirty(){put('resultState','Recalculate');$('resultState').classList.add('dirty')}
$('workloadForm').oninput=dirty
$('template').onchange=e=>{const t=T[e.target.value];if(t){traffic=t.traffic;$('name').value=t.label;preview()}else $('editTraffic').click()}
$('editTraffic').onclick=()=>{
 $('trafficFields').innerHTML=traffic.map((v,i)=>'<label>'+hour(i)+'<input required type="number" min="0" max="1000000" step="any" value="'+v+'"></label>').join('')
 $('trafficDialog').showModal()
}
$('trafficForm').onsubmit=e=>{e.preventDefault();traffic=Array.from($('trafficFields').querySelectorAll('input'),i=>+i.value);$('template').value='custom';$('trafficDialog').close();preview();dirty()}
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>$(b.dataset.close).close())
$('workloadForm').onsubmit=async e=>{e.preventDefault();const w=read(),r=await api('estimate',w);if(JSON.stringify(w)!==JSON.stringify(read()))return;render(r);$('results').scrollIntoView({block:'start'})}
$('simMode').onchange=simulation
$('resetBtn').onclick=()=>location.assign('/')
$('reportBtn').onclick=()=>{if(!$('workloadForm').reportValidity())return;render(estimate(read()));$('costTable').parentElement.open=true;window.print()}
window.onresize=draw
function session(s){
 signed=s.authenticated;put('accountName',signed?'Evaluator':'Guest workspace');put('accountDetail',signed?'Sign out':'Sign in to save scenarios');put('topLogin',signed?'Sign out':'Sign in')
}
$('account').onclick=$('topLogin').onclick=async()=>{if(!signed)return $('loginDialog').showModal();await api('session',undefined,'DELETE');location.assign('/')}
$('loginForm').onsubmit=async e=>{e.preventDefault();try{session(await api('session',{email:$('email').value,password:$('password').value}));$('loginDialog').close();$('loginForm').reset();toast('Signed in');if($('planner').hidden)load()}catch(err){put('loginError',err.message);$('loginError').hidden=false}}
$('saveBtn').onclick=async()=>{
 if(!signed)return $('loginDialog').showModal()
 if(!$('workloadForm').reportValidity())return
 const r=await api('scenarios',read());render(r.result);history.replaceState(null,'','/scenario/'+r.id);toast('Saved to cloud. Copy the address to share.')
}
async function load(){
 if(!signed){for(let k of ['savedContent','compareContent'])put(k,'Sign in to access saved workloads.');return $('loginDialog').showModal()}
 rows=await api('scenarios')
 const content=$('savedContent');content.replaceChildren();content.className='card saved-grid'
 if(!rows.length)content.textContent='Save your first workload from Overview.'
 for(const row of rows){
 const box=document.createElement('article');box.className='saved-item'
 box.innerHTML='<h3>'+escape(row.name)+'</h3><p>'+new Date(row.created_at).toLocaleString()+' · '+row.workload.users+' users</p><div class="actions"><button class="small-btn">Open</button><button class="small-btn">Copy link</button><button class="small-btn danger">Delete</button></div>'
 const [open,copy,del]=box.querySelectorAll('button'),url=location.origin+'/scenario/'+row.id
 open.onclick=()=>location.assign(url);copy.onclick=async()=>{await navigator.clipboard.writeText(url);toast('Link copied')}
 del.onclick=async()=>{if(confirm('Delete this scenario and disable its shared link?')){await api('scenarios?id='+row.id,undefined,'DELETE');load()}}
 content.append(box)
 }
 for(const k of ['compareA','compareB'])$(k).replaceChildren(...rows.map(r=>new Option(r.name+' · '+r.id.slice(0,5),r.id)))
 $('compareB').selectedIndex=1;put('compareContent','Choose two different saved workloads.')
}
$('runCompare').onclick=()=>{
 const [a,b]=['compareA','compareB'].map(k=>rows.find(r=>r.id===$(k).value))
 if(!a||!b||a===b)return toast('Select two different saved workloads.')
 const pair=[a,b].map(r=>estimate(r.workload))
 $('compareContent').className='table-wrap'
 $('compareContent').innerHTML=table(['Metric',a.name,b.name],[...fields.slice(1,5).map(k=>[k,...pair.map(r=>r.workload[k])]),...['service','deployment'].map(k=>[k,...pair.map(r=>r.recommendation[k])]),...pair[0].options.map((o,i)=>[o.label,...pair.map(r=>money(r.options[i].total))]),['Breach hours',...pair.map(r=>r.simulator.breachHours.length)],['Scaling savings',...pair.map(r=>money(r.simulator.savings))]])
}
function go(id){
 document.querySelectorAll('.view').forEach(v=>v.hidden=v.id!==id)
 document.querySelectorAll('.nav').forEach(b=>{b.classList.toggle('active',b.dataset.view===id);if(b.dataset.view===id)put('breadcrumb',b.textContent.trim())})
 $('sidebar').classList.remove('open');window.scrollTo(0,0)
 if(['saved','compare'].includes(id))load();else if(id==='planner')draw()
}
document.querySelectorAll('[data-view],[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.view||b.dataset.go))
$('mobileMenu').onclick=()=>$('sidebar').classList.toggle('open')
$('rulesContent').innerHTML='<div class="rule-grid">'+[...new Set(RULES.map(r=>r.group))].map(g=>'<article class="card rule-list"><h2>'+g+' · first match wins</h2>'+RULES.filter(r=>r.group===g).map(r=>'<div class="rule">'+r.condition+'<strong>'+r.result+'</strong><p>'+r.reason+'</p></div>').join('')+'</article>').join('')+'</div>'
$('rateContent').innerHTML=table(['Option','Rate','Capacity'],[...Object.values(C.iaas).map(v=>[v.label+' · '+v.cpu+' vCPU / '+v.ram+' GB',money(v.rate)+'/hour',v.capacity+' req/s']),['Reserved','40% off × 720 hours','Same as VM'],['PaaS','₹6/hour','150 req/s'],['SaaS','₹150/user/month','Unlimited'],['On-premise','₹2,40,000 over 36 months + ₹3,000/month','400 req/s'],['Storage','₹2/GB-month','—'],['Transfer','₹5/GB','—']])
render(estimate(read()))
api('session').then(session)
if(location.pathname.startsWith('/scenario/')){
 const r=await api('scenarios?id='+encodeURIComponent(location.pathname.split('/')[2]))
 for(const k of fields)$(k)[$(k).type==='checkbox'?'checked':'value']=r.workload[k]
 traffic=r.workload.traffic;$('template').value='custom';render(r.result)
}
