import assert from 'node:assert/strict'
import {Game} from '../reference/assets/Game.ts'

const checks=[]
function test(name,body){checks.push([name,body])}
function start(){
  const g=new Game()
  g.step(['Enter'],['Enter'])
  return g
}
function drive(g,limit=22000,until=g=>['win','lose'].includes(g.phase),policy=g=>g.bot()){
  let old=[]
  for(let n=1;n<=limit;n++){
    const k=policy(g)
    g.step(k,k.filter(code=>!old.includes(code)))
    old=k
    if(until(g))return n
  }
  throw Error('No transition after '+limit+' steps '+JSON.stringify(g.snapshot()))
}
const right=()=>['ArrowRight']
function ticks(g,n,k=[]){for(let i=0;i<n;i++)g.step(k,i?[]:k)}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' expected '+b)
test('Title ignores movement and held Enter',()=>{
  const g=new Game()
  g.step(['Enter','KeyD'],[]);assert.equal(g.phase,'title')
  assert.equal(g.x,130);assert.equal(g.ticks,0)
})
test('Entry, first grounded collision and horizontal acceleration',()=>{
  const g=start();ticks(g,1,['KeyD'])
  assert.equal(g.phase,'play');near(g.x,130.55);assert.equal(g.y,522)
  assert.ok(g.grounded&&g.charge)
})
test('Horizontal cap, braking and left wall',()=>{
  const g=start();ticks(g,20,right());near(g.vx,3.5);ticks(g,7);near(g.vx,0)
  ticks(g,120,['KeyA']);assert.equal(g.x,26)
})
test('Opposed inputs cancel',()=>{
  const g=start();ticks(g,60,['KeyA','ArrowRight']);assert.equal(g.x,130)
})
test('Jump integrates one step of gravity, no midair repeat',()=>{
  const g=start();ticks(g,1,['Space']);near(g.vy,-10.37);near(g.y,511.63)
  ticks(g,1);ticks(g,1,['Space']);assert.equal(g.jumps,1);near(g.vy,-9.51)
  ticks(g,50);assert.equal(g.y,522);assert.ok(g.grounded);assert.equal(g.jumps,1)
})
test('Jump buffered four frames before landing launches next step',()=>{
  const g=start();ticks(g,1,['KeyW']);ticks(g,45);assert.ok(!g.grounded)
  ticks(g,1,['ArrowUp']);ticks(g,3);assert.ok(g.grounded)
  ticks(g,1);assert.equal(g.jumps,2);assert.ok(g.vy<0)
})
test('Coyote jumps succeed just beyond rail, expire at fifth unsupported step',()=>{
  for(const delay of [3,4]){
    const g=start();drive(g,140,g=>!g.grounded,right)
    ticks(g,delay,right());ticks(g,1,['Space']);assert.equal(g.jumps,delay===3?1:0)
  }
})
test('Toggle sets direction, consumes charge, clears grace and starts lockout',()=>{
  const g=start();ticks(g,1,['KeyF']);assert.equal(g.d,-1);near(g.vy,-2.43)
  assert.ok(!g.charge&&!g.grounded);assert.equal(g.grace,0);assert.equal(g.cooldown,18)
  ticks(g,1);ticks(g,1,['KeyF']);assert.equal(g.flips,1)
  ticks(g,16);assert.equal(g.cooldown,0)
  ticks(g,1,['KeyX']);assert.equal(g.flips,1);assert.ok(!g.charge)
})
test('Ceiling recharges boots, inverted jump accelerates toward roof',()=>{
  const g=start();drive(g,180,g=>g.d<0&&g.grounded)
  assert.equal(g.y,222);assert.ok(g.charge);ticks(g,1,['Space']);near(g.vy,10.37)
  ticks(g,50);assert.equal(g.y,222)
})
test('Pause freezes local clock, position and cooldown',()=>{
  const g=start();ticks(g,1,['KeyF']);ticks(g,1,['KeyP'])
  const a=g.snapshot();assert.equal(a.phase,'pause')
  ticks(g,100,['ArrowRight','Space']);assert.deepEqual(g.snapshot(),a)
  ticks(g,1,['Escape']);assert.equal(g.phase,'play');assert.equal(g.ticks,1)
})
test('Salt crystal requires both axes inside strict pickup window',()=>{
  for(const [dx,dy,count] of [[31,0,0],[0,40,0],[30,39,1]]){
    const g=start(),m=g.map.marks[0]
    g.x=m.x+dx;g.y=m.cy+dy;g.vy=-.43
    ticks(g,1);assert.equal(g.gems,count);assert.equal(g.score,count*100)
    ticks(g,1);assert.equal(g.gems,count)
  }
})
test('Two consecutive crystals score 100 then 110',()=>{
  const g=start();drive(g,400,g=>g.gems===2);assert.equal(g.score,210);assert.equal(g.best,2)
})
test('Missed flip causes pressure loss, spawn and full charge',()=>{
  const g=start();drive(g,180,g=>g.scars>0,right)
  assert.equal(g.hp,5);assert.equal(g.x,130);assert.equal(g.d,1)
  assert.ok(g.charge&&g.grounded);assert.equal(g.cause,'脱轨失压')
})
test('Inverted spike kills unjumping route and breaks streak',()=>{
  const g=start();drive(g,360,g=>g.scars>0,g=>g.bot().filter(k=>k!=='Space'))
  assert.equal(g.cause,'刺栅穿透');assert.equal(g.streak,0);assert.equal(g.score,100)
})
test('Beacon heals one, awards 200 once and holds after falling',()=>{
  const g=start();g.hp=4;drive(g,800,g=>g.cp===1)
  assert.equal(g.hp,5);assert.equal(g.score,100+110+120+200)
  drive(g,340,g=>g.scars===1,right)
  assert.equal(g.x,2301);assert.equal(g.y,546);assert.equal(g.hp,4)
  ticks(g,30);assert.equal(g.score,530);assert.equal(g.hp,4);assert.equal(g.cp,1)
})
test('First exit needs ground contact and final polarity',()=>{
  const g=start();g.x=g.map.end;g.y=400;g.d=-1;ticks(g,1);assert.equal(g.phase,'play')
  g.d=1;ticks(g,1);assert.equal(g.phase,'play')
  drive(g,60,g=>g.phase==='dock',()=>[]);assert.equal(g.score,1300)
})
test('Manual route independent of bot reaches lock with all six crystals',()=>{
  const g=start()
  for(let t=1;t<=1400&&g.phase==='play';t++){
    const tap=[97,443,954,1117].includes(t)?['KeyF']:[262,770].includes(t)?['Space']:[]
    g.step(['KeyD',...tap],tap)
  }
  assert.equal(g.phase,'dock');assert.equal(g.gems,6);assert.equal(g.score,750+200+1300)
})
test('Hull and multiplier choices are exclusive and reset stage spawn',()=>{
  for(const k of ['Digit1','Enter','Digit2']){
    const g=start();drive(g,1500,g=>g.phase==='dock');ticks(g,1,[k])
    assert.equal(g.stage,1);assert.equal(g.x,130);assert.equal(g.cp,0)
    assert.equal(g.hp,k==='Digit2'?6:8);assert.equal(g.maxHp,g.hp)
    assert.equal(g.multiplier,k==='Digit2'?2:1)
    drive(g,220,g=>g.found===1);assert.equal(g.score,2250+g.multiplier*100+60)
  }
})
test('Mine patrol varies, direct impact costs one HP',()=>{
  const g=start();drive(g,2400,g=>g.stage===1)
  const m=g.map.marks.find(m=>m.k==='M'),x=g.mine(m)
  ticks(g,15);assert.notEqual(g.mine(m),x);assert.ok(Math.abs(g.mine(m)-m.x)<=17)
  g.x=m.x;g.y=m.y-m.d*24;g.d=m.d;ticks(g,1)
  assert.equal(g.cause,'巡雷碰撞');assert.equal(g.hp,7)
})
test('Gate opens at phase zero and closes at phase 94',()=>{
  const g=start();drive(g,4500,g=>g.stage===2);const m=g.map.marks[0]
  const contact=t=>{g.local=g.period-m.offset+t-1;g.x=m.x;ticks(g,1)}
  contact(0);assert.equal(g.gate(m),94);assert.equal(g.hp,8)
  contact(93);assert.equal(g.gate(m),1);assert.equal(g.hp,8)
  contact(94);assert.equal(g.gate(m),-80);assert.equal(g.hp,7);assert.equal(g.cause,'脉冲灼伤')
})
test('Suspension captures at y=360 and allows second airborne inversion',()=>{
  const g=start();drive(g,8200,g=>g.hover)
  assert.equal(g.stage,3);assert.equal(g.y,360);assert.ok(!g.grounded&&g.charge)
  const flips=g.flips;ticks(g,18,right());assert.equal(g.y,360)
  drive(g,100,g=>g.grounded);assert.equal(g.flips,flips+1);assert.equal(g.d,1);assert.equal(g.scars,0)
})
test('All five layouts have ordered events, safe beacon rails and valid exits',()=>{
  const g=new Game()
  for(let i=0;i<5;i++){
    drive(g,160,g=>g.phase==='play');assert.equal(g.stage,i)
    const {rails,marks,end,d}=g.map
    assert.ok(rails.every(r=>r.a<r.b&&[1,-1].includes(r.d)&&r.y>=150&&r.y<=570))
    assert.ok(marks.every((m,j)=>'FSJMGVC'.includes(m.k)&&(!j||m.x>marks[j-1].x+400)))
    const beacons=marks.filter(m=>m.k==='C');assert.ok(beacons.length>0)
    for(const m of beacons)assert.ok(rails.some(r=>r.a<m.x-36&&r.b>m.x+36&&r.y===m.y&&r.d===m.d))
    assert.equal(end,marks.at(-1).x+465);assert.equal(rails.at(-1).b,end+175);assert.equal(rails.at(-1).d,d)
    drive(g,7200,g=>g.phase!=='play');assert.equal(g.phase,i<4?'dock':'win')
  }
})
test('Five-stage no-hit win, all crystals, beacons, shots, reset',()=>{
  const g=new Game(),shots=new Set(['title'])
  drive(g,22000,g=>{shots.add(g.snapshot().shot);return g.phase==='win'})
  assert.equal(g.scars,0);assert.equal(g.gems,6+14+18+23+37);assert.equal(g.cp,6)
  assert.equal(g.flips,63);assert.equal(g.jumps,38);assert.ok(g.ticks>=18000&&g.ticks<54000)
  for(const s of ['descent','gravity','upgrade','inverted','pulse','suspension','reactor','win'])assert.ok(shots.has(s),s)
  ticks(g,1,['KeyR']);assert.deepEqual(g.snapshot(),new Game().snapshot())
})
test('Right-only loses six lives, R clears state and Enter starts again',()=>{
  const g=start();drive(g,1000,g=>g.phase==='lose',right)
  assert.equal(g.scars,6);assert.equal(g.hp,0);assert.equal(g.snapshot().shot,'lose')
  ticks(g,1,['KeyR']);assert.deepEqual(g.snapshot(),new Game().snapshot())
  ticks(g,1,['Enter']);assert.equal(g.phase,'play');assert.equal(g.hp,6)
})
let passed=0
for(const [name,body] of checks){
  try{body();passed++;console.log('ok',name)}
  catch(error){console.error('FAIL',name,error);process.exitCode=1}
}
console.log(JSON.stringify({passed,total:checks.length}))
