// Only keys go into Game.step. Seeds control input delay, never the map.
import {Game} from '../reference/assets/Game.ts'
import {writeFileSync} from 'node:fs'
function play(policy,seed,delay){
  const g=new Game(),stages=[]
  let old=[],pending='',count=0,state=seed
  function choose(){
    if(g.phase==='dock'&&g.age>=60&&['hull','crystal'].includes(policy))return [policy==='hull'?'Digit1':'Digit2']
    if(g.phase!=='play')return g.bot()
    if(policy==='run')return ['ArrowRight']
    const keys=g.bot()
    if(policy==='noBrake'&&!keys.length)return ['ArrowRight']
    if(!delay)return keys
    const action=keys.find(k=>k==='KeyF'||k==='Space')
    if(!pending&&action){
      pending=action
      state=(Math.imul(1664525,state)+1013904223)>>>0
      count=Math.floor(state/4294967296*(delay+1))
    }
    if(!pending)return keys
    const movement=keys.filter(k=>k!=='KeyF'&&k!=='Space')
    if(count--<=0){movement.push(pending);pending=''}
    return movement
  }
  for(let i=0;i<42000;i++){
    const keys=choose(),before=g.phase
    g.step(keys,keys.filter(k=>!old.includes(k)))
    old=keys
    if(g.phase!==before&&['win','dock','lose'].includes(g.phase)){
      stages.push({stage:g.stage+1,phase:g.phase,end:g.map.end,ticks:g.local,hp:g.hp,crystals:g.found,beacons:g.cp,score:g.score})
      if(g.phase!=='dock')break
    }
  }
  return {policy,seed,delay,phase:g.phase,stage:g.stage+1,ticks:g.ticks,hp:g.hp,cap:g.maxHp,deaths:g.scars,score:g.score,crystals:g.gems,flips:g.flips,jumps:g.jumps,stages}
}
const runs=['mixed','hull','crystal','run','noBrake'].map(k=>play(k,0,0))
const summary=[]
for(const delay of [4,8,12,16]){
  const group=Array.from({length:12},(_,i)=>play('late',20261227+i,delay))
  runs.push(...group)
  summary.push({delay,n:group.length,win:group.filter(r=>r.phase==='win').length,
    minDamage:Math.min(...group.map(r=>r.deaths)),maxDamage:Math.max(...group.map(r=>r.deaths)),
    minCrystals:Math.min(...group.map(r=>r.crystals)),maxCrystals:Math.max(...group.map(r=>r.crystals))})
}
const data={source:'Game.step input simulation at 60Hz, not human play',summary,runs}
writeFileSync(new URL('strategies.json',import.meta.url),JSON.stringify(data,null,2)+'\n')
console.log(JSON.stringify({base:runs.slice(0,5).map(({stages,...r})=>r),summary}))
