import { CONFIG as C, TEMPLATES } from './config.js';
const sum = a => a.reduce((a,b)=>a+b,0);
const round = n => Math.round((n+Number.EPSILON)*100)/100;
function number(x, name, max, integer=false) {
  if (x === '' || x === null || x === undefined || typeof x === 'boolean' || (typeof x !== 'number' && typeof x !== 'string')) throw new Error(name+' is required.');
  const n = Number(x);
  if (!Number.isFinite(n) || n<0 || n>max || (integer&&!Number.isInteger(n))) throw new Error(name+' must be '+(integer?'a whole number':'a number')+' between 0 and '+max+'.');
  return n;
}
export function normalize(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Send a workload object.');
  const traffic = raw.traffic ?? TEMPLATES[raw.template]?.traffic;
  if (!Array.isArray(traffic) || traffic.length !== C.hoursPerDay) throw new Error('Traffic must contain exactly 24 hourly values.');
  const vmSize = raw.vmSize ?? 'small';
  if (!Object.hasOwn(C.iaas, vmSize)) throw new Error('Invalid VM size.');
  const bool = (value, key) => { if (value !== undefined && typeof value !== 'boolean') throw new Error(key+' must be true or false.'); return value ?? false; };
  return {
    name: String(raw.name ?? 'Untitled workload').trim().slice(0,100) || 'Untitled workload',
    users: number(raw.users,'Users',1000000,true),
    storageGB: number(raw.storageGB,'Storage',1000000),
    transferGB: number(raw.transferGB,'Data transfer',1000000),
    traffic: traffic.map((v,i)=>number(v,'Hour '+String(i).padStart(2,'0')+' traffic',1000000)),
    vmSize,
    osControl:bool(raw.osControl,'osControl'),
    campusData:bool(raw.campusData,'campusData'),
    readyMade:bool(raw.readyMade,'readyMade'),
    publicFacing:bool(raw.publicFacing,'publicFacing'),
    sharedInstitutions:bool(raw.sharedInstitutions,'sharedInstitutions')
  };
}
export function recommend(w) {
  let service, serviceReason, deployment, deploymentReason;
  if(w.osControl){service='IaaS';serviceReason='You need OS-level control, so choose virtual machines with a configurable guest OS.';}
  else if(w.readyMade){service='SaaS';serviceReason='A ready-made application removes the need to manage your own servers or code.';}
  else {service='PaaS';serviceReason='A custom application without OS control can use a managed runtime and focus on code.';}
  if(w.campusData && w.publicFacing){deployment='Hybrid Cloud';deploymentReason='Keep restricted data on campus and serve public workloads through public cloud.';}
  else if(w.campusData){deployment='Private Cloud';deploymentReason='The campus data restriction requires dedicated, privately controlled infrastructure.';}
  else if(w.sharedInstitutions){deployment='Community Cloud';deploymentReason='Related institutions share infrastructure with common governance requirements.';}
  else {deployment='Public Cloud';deploymentReason='No campus restriction or community requirement; shared provider resources suit the workload.';}
  return {service,serviceReason,deployment,deploymentReason};
}
export function simulate(traffic, capacity, rate, maxScaleUp=Infinity) {
  const needed = traffic.map(r=>Math.max(C.minInstances, Math.ceil(r/(capacity*C.utilization))));
  const peak = Math.max(...needed);
  const active = [], requested = [], breachHours = [], saturatedHours = [];
  for(let hour=0;hour<C.hoursPerDay;hour++){
    // Assume a cold start with one instance. New requests become available after the configured delay.
    const previous=hour===0?C.minInstances:active[hour-1];
    const due=hour>=C.scaleUpDelay?requested[hour-C.scaleUpDelay]:C.minInstances;
    const available=Math.max(C.minInstances,due);
    // Remove spare instances immediately; never count an instance before it is ready.
    active[hour]=Math.max(C.minInstances,Math.min(available,needed[hour]));
    requested[hour]=needed[hour]>active[hour]?Math.min(needed[hour],active[hour]+maxScaleUp):active[hour];
    if(active[hour]<needed[hour]) breachHours.push(hour);
    if(traffic[hour]>active[hour]*capacity) saturatedHours.push(hour);
  }
  const fixedHours=peak*C.hoursPerDay, activeHours=sum(active), idealHours=sum(needed);
  return { capacity, rate, needed, active, requested, fixed:Array(C.hoursPerDay).fill(peak), peak,
    fixedHours, activeHours, idealHours, breachHours, saturatedHours,
    wastePercent:round((fixedHours-idealHours)/fixedHours*100),
    fixedMonthlyCost:round(fixedHours*C.daysPerMonth*rate),
    elasticMonthlyCost:round(activeHours*C.daysPerMonth*rate),
    savings:round((fixedHours-activeHours)*C.daysPerMonth*rate)
  };
}
export function estimate(raw) {
  const w=normalize(raw), vm=C.iaas[w.vmSize], sim=simulate(w.traffic,vm.capacity,vm.rate),
    paasSim=simulate(w.traffic,C.paas.capacity,C.paas.rate,C.paas.maxScaleUp);
  const storage=round(w.storageGB*C.storagePerGB), transfer=round(w.transferGB*C.transferPerGB),
    monthlyHours=C.hoursPerDay*C.daysPerMonth;
  const onPremCount=Math.max(C.minInstances,Math.ceil(Math.max(...w.traffic)/(C.onPrem.capacity*C.utilization)));
  const make=(id,label,compute,detail)=>({id,label,compute:round(compute),storage,transfer,total:round(compute+storage+transfer),detail});
  const options=[
    make('ondemand','On-demand IaaS',sim.elasticMonthlyCost,vm.label+' VM · measured active instance-hours'),
    make('reserved','Reserved IaaS',sim.peak*monthlyHours*vm.rate*(1-C.reservedDiscount),sim.peak+' peak VMs · 720 hours each'),
    make('paas','PaaS',paasSim.elasticMonthlyCost,'Managed app instances · scales one at a time'),
    make('saas','SaaS',w.users*C.saasPerUser,w.users+' users × monthly subscription'),
    make('onprem','On-premise',onPremCount*(C.onPrem.purchase/C.onPrem.amortizationMonths+C.onPrem.upkeep),onPremCount+' server(s) · capital cost over 36 months + upkeep')
  ];
  // Optimize the reserved base against ideal hourly demand to ensure no undersizing in the mixed plan.
  // Cost changes slope at demand values, so only unique hourly needs and zero must be evaluated.
  let mixed;
  for(const base of [0,...new Set(sim.needed)]){
    const reserved=base*monthlyHours*vm.rate*(1-C.reservedDiscount);
    const onDemand=sum(sim.needed.map(n=>Math.max(0,n-base)))*C.daysPerMonth*vm.rate;
    const compute=round(reserved+onDemand);
    if(!mixed || compute<mixed.compute) mixed={reservedInstances:base, reservedCompute:round(reserved), onDemandCompute:round(onDemand), compute,total:round(compute+storage+transfer)};
  }
  // Cumulative cash flow: actual on-prem purchase upfront; no amortization double count.
  const curve=Array.from({length:61},(_,month)=>({month, cloud:round(options[0].total*month),
    onprem:round(onPremCount*C.onPrem.purchase+(onPremCount*C.onPrem.upkeep+storage+transfer)*month)}));
  const crossing=curve.find(p=>p.month>0&&p.onprem<=p.cloud)?.month??null;
  return {workload:w, recommendation:recommend(w), options, simulator:sim, paasSimulator:paasSim,
    cheapest:options.reduce((a,b)=>a.total<=b.total?a:b).id, mixedPlan:mixed, breakEven:{month:crossing,curve,onPremServers:onPremCount},
    assumptions:['All prices are fictional; no actual charges.', 'Storage and data-out use the common ABES rate card for every option, including SaaS and on-premise, for a like-for-like comparison.', 'On-demand and PaaS compute use actual active instance-hours; reserved and on-premise provision for peak at 70% utilization.', 'Scaling starts at one instance; increases take one hour and PaaS adds at most one per hour. A target-utilization breach means active instances are below the target requirement; physical saturation is reported separately.', 'Mixed plan uses ideal hourly target demand (preplanned capacity) rather than the delayed schedule.', 'Break-even compares cumulative on-demand cloud costs and upfront on-premise capital plus monthly upkeep.']};
}
