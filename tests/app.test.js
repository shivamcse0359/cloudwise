import {test} from 'node:test'
import assert from 'node:assert/strict'
import {estimate} from '../public/js/engine.js'
const w={users:10,storageGB:50,transferGB:100,traffic:Array(24).fill(0)}
test('minimum, monthly prices',()=>assert.deepEqual(estimate(w).options.map(o=>o.total),[3480,2328,4920,2100,10266.67]))
test('delay',()=>assert.deepEqual(estimate({...w,traffic:Array(24).fill(71)}).simulator.breachHours,[0]))
test('validation',()=>assert.throws(()=>estimate({...w,traffic:[1]})))
test('hybrid',()=>assert.equal(estimate({...w,campusData:true,publicFacing:true}).recommendation.deployment,'Hybrid Cloud'))
test('service selection respects OS control and ready-made software',()=>{
 assert.equal(estimate({...w,osControl:true,readyMade:true}).recommendation.service,'IaaS')
 assert.equal(estimate({...w,readyMade:true}).recommendation.service,'SaaS')
 assert.equal(estimate(w).recommendation.service,'PaaS')
})
test('a spike incurs a breach and immediate scale-down',()=>{
 const traffic=Array(24).fill(0);traffic[3]=350;traffic[4]=350
 const s=estimate({...w,traffic}).simulator
 assert.equal(s.active[3],1);assert.equal(s.active[4],5);assert.equal(s.active[5],1)
 assert.deepEqual(s.breachHours,[3])
})
test('PaaS adds at most one instance at a time',()=>{
 const r=estimate({...w,traffic:Array(24).fill(420)}).paasSimulator
 assert.deepEqual(r.active.slice(0,5),[1,2,3,4,4])
 assert.deepEqual(r.breachHours,[0,1,2])
})
test('reject negative traffic and fractional user counts',()=>{
 assert.throws(()=>estimate({...w,traffic:Array(24).fill(-1)}))
 assert.throws(()=>estimate({...w,users:1.5}))
})
