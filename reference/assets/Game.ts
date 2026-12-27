// Brine Inversion | fixed-step simulation and procedural artwork. Units: px, ticks.
type Rail={a:number,b:number,y:number,d:number}
type EventMark={k:string,x:number,y:number,d:number,offset:number,taken:boolean,cy:number}
type Spark={x:number,y:number,vx:number,vy:number,t:number,c:string}
const tide=[
  {name:'沉箱入口',depth:680,tempo:600,path:'FSFC JFF',hint:'在箭头处按 F 换轨，遇红刺按空格跳'},
  {name:'鲸骨货栈',depth:1240,tempo:550,path:'JFSFC MJFFC SFJMFC F',hint:'从裂隙前起跳，倒挂时也能跳过巡雷'},
  {name:'脉冲泵房',depth:2170,tempo:520,path:'GFSJC FGFMJC GSFMC JGFFS',hint:'红色电闸前停步，绿灯亮起后再穿过'},
  {name:'悬盐裂谷',depth:3560,tempo:505,path:'VFJVFC GMFVC SVFJMC VFGVFC VJMS',hint:'宽裂谷前按 F，在蓝色悬带中移过中线再按 F'},
  {name:'黑潮反应堆',depth:5800,tempo:475,path:'FVMGFC JSFVGC MFJVFC GSVFMC VJFGSC MVFGVFC JSVGFM',hint:'留意巡雷和闸门，利用悬带连续换向'}
]
const ice='#71F4FF',amber='#FFCE62',green='#78FFD2',red='#FF5966',white='#E9FCFF',navy='#051421',mute='#87B2C9',violet='#C3A4FF'
const clamp=(v:number,a:number,b:number)=>Math.min(b,Math.max(v,a))
const mod=(v:number,n:number)=>((v%n)+n)%n
const pad=(n:number)=>('0'+n).slice(-2)
const stamp=(t:number)=>pad(Math.floor(t/3600))+':'+pad(Math.floor(t/60)%60)
const floorY=546,roofY=174
function route(level:number) {
  const spec=tide[level],rails:Rail[]=[],marks:EventMark[]=[]
  let x=0,y=floorY,d=1,start=0
  const add=(end:number)=>rails.push({a:start,b:end,d,y})
  for (const k of spec.path.replace(/ /g,'')) {
    const i=marks.length
    x+=i===0?530:spec.tempo+((i*37+level*31)%101)-50+(k==='V'?100:0)
    const cy=k==='F'||k==='V'?360:y-d*('JMS'.includes(k)?120:32)
    marks.push({k,x,y,d,offset:(i*61+level*43)%180,taken:false,cy})
    if(k==='F'){
      add(x-20)
      d=-d
      y=(d===1?floorY:roofY)+d*(((i+level)%3)-1)*24
      start=x-110
    }else if(k==='J'||k==='V'){
      const gap=k==='J'?44:114
      add(x-gap);start=x+gap
    }
  }
  const end=x+465
  add(end+175)
  return {rails,marks,end,d,y}
}
export class Game {
  phase='title'
  sound=''
  stage=0
  map=route(0)
  hp=6
  maxHp=6
  score=0
  multiplier=1
  frame=0
  ticks=0
  local=0
  age=0
  x=130
  y=floorY-24
  vx=0
  vy=0
  d=1
  face=1
  grounded=true
  hover=false
  charge=true
  cooldown=0
  grace=5
  buffer=0
  cp=0
  spawn={x:130,y:floorY,d:1}
  scars=0
  flips=0
  jumps=0
  gems=0
  found=0
  streak=0
  best=0
  flash=0
  ripple=0
  popup=''
  notice=0
  cause=''
  sparks:Spark[]=[]
  trail:number[][]=[]
  get spec(){return tide[this.stage]}
  get period(){return [180,180,174,156,138][this.stage]}
  get open(){return [90,90,94,82,70][this.stage]}
  gate(m:EventMark){
    const t=mod(this.local+m.offset,this.period)
    return t<this.open?this.open-t:t-this.period
  }
  mine(m:EventMark){return m.x+17*Math.sin((this.local+m.offset)*0.043)}
  private burst(x:number,y:number,c:string,n=10){
    for(let j=0;j<n;j++){
      const a=j*2.4+this.frame/12,s=1+(j%5)*0.8
      this.sparks.push({x,y,vx:s*Math.cos(a),vy:s*Math.sin(a),t:15+j%9,c})
    }
    this.sparks=this.sparks.slice(-21)
  }
  private say(s:string,t=86){this.popup=s;this.notice=t}
  private restore(){
    this.x=this.spawn.x;this.d=this.spawn.d;this.y=this.spawn.y-this.d*24
    this.vx=this.vy=this.buffer=this.cooldown=this.ripple=0
    this.face=1;this.grace=5;this.grounded=this.charge=true;this.hover=false
    this.sparks=[];this.trail=[]
  }
  private crash(why:string){
    this.cause=why;this.hp--;this.scars++;this.streak=0;this.sound='hit'
    this.flash=28
    if(!this.hp){this.phase='lose';this.age=0;return}
    this.restore()
    this.say(why+'   /   已回到'+(this.cp?'信标 '+pad(this.cp):'入口'))
    this.burst(this.x,this.y,red)
  }
  private invert(){
    this.d=-this.d;this.vy=this.d*2
    this.charge=this.hover=this.grounded=false
    this.grace=this.buffer=0;this.cooldown=18;this.flips++
    this.ripple=20;this.sound='jump'
    this.burst(this.x,this.y,this.d===1?ice:violet)
  }
  private advance(){
    this.stage++;this.phase='play';this.map=route(this.stage)
    this.spawn={x:130,y:floorY,d:1}
    this.local=this.age=this.cp=this.found=this.notice=this.flash=0
    this.hp=this.maxHp
    this.restore()
  }
  step(keys:string[],pressed:string[]):void {
    this.frame++;this.age++
    const tap=(k:string)=>pressed.includes(k)
    if(this.phase==='title'){
      if(tap('Enter')){this.phase='play';this.age=0;this.sound='coin'}
      return
    }
    if(this.phase==='lose'||this.phase==='win'){
      if(tap('KeyR')) Object.assign(this,new Game())
      return
    }
    if(this.phase==='dock'){
      if(tap('Digit1')||tap('Digit2')||tap('Enter')){
        if(tap('Digit2'))this.multiplier++
        else this.maxHp+=2
        this.advance();this.sound='coin'
      }
      return
    }
    if(tap('KeyP')||tap('Escape')){
      this.phase=this.phase==='play'?'pause':'play';return
    }
    if(this.phase==='pause')return
    this.ticks++;this.local++
    if(this.cooldown)this.cooldown--
    if(this.flash)this.flash--
    if(this.ripple)this.ripple--
    if(this.notice)this.notice--
    this.trail.unshift([this.x,this.y]);this.trail.length=Math.min(8,this.trail.length)
    for(const s of this.sparks){s.x+=s.vx;s.y+=s.vy;s.vy-=0.045;s.t--}
    this.sparks=this.sparks.filter(s=>s.t>0)
    const dir=Number(keys.includes('ArrowRight')||keys.includes('KeyD'))-Number(keys.includes('ArrowLeft')||keys.includes('KeyA'))
    if(dir)this.face=dir
    this.vx+=clamp(dir*3.5-this.vx,-0.55,0.55)
    this.x=clamp(this.x+this.vx,26,this.map.end+84)
    if(tap('Space')||tap('KeyW')||tap('ArrowUp'))this.buffer=7
    if(tap('KeyF')||tap('KeyX')){
      if(this.charge&&!this.cooldown)this.invert()
      else this.say('磁靴冷却中   /   吸附轨道或悬带后再翻转',45)
    }
    if(this.buffer&&this.grace){
      this.vy=-10.8*this.d;this.grace=this.buffer=0;this.grounded=false
      this.sound='jump';this.jumps++;this.burst(this.x,this.y+this.d*20,white,6)
    }
    if(this.buffer)this.buffer--
    const old=this.y,was=this.grounded
    this.grounded=false
    const band=this.map.marks.find(m=>m.k==='V'&&Math.abs(this.x-m.x)<=208&&this.d===-m.d)
    if(!band)this.hover=false
    if(!this.hover){
      this.vy=clamp(this.vy+0.43*this.d,-11.5,11.5)
      this.y+=this.vy
      if(band&&(old-360)*this.d<=0&&(this.y-360)*this.d>=0){
        this.y=360;this.vy=0;this.charge=this.hover=true
        this.sound='coin';this.burst(this.x,this.y,ice)
      }
      for(const r of this.map.rails){
        if(r.d!==this.d||this.x<r.a-10||this.x>r.b+10||this.vy*this.d<0)continue
        const center=r.y-24*this.d
        if((old-center)*this.d<=0&&(this.y-center)*this.d>=0){
          this.y=center;this.vy=0;this.grounded=this.charge=true
          if(!was)this.burst(this.x,r.y,ice,6)
          break
        }
      }
    }
    this.grace=this.grounded?5:Math.max(0,this.grace-1)
    if(this.y<85||this.y>635){this.crash('脱轨失压');return}
    for(const m of this.map.marks){
      const dx=this.x-m.x,h=(m.y-this.y)*m.d
      if(Math.abs(dx)>200)continue
      if(m.k==='S'&&Math.abs(dx)<42&&h<56&&h>0){this.crash('刺栅穿透');return}
      if(m.k==='M'&&Math.abs(this.x-this.mine(m))<32&&h<61&&h>0){this.crash('巡雷碰撞');return}
      if(m.k==='G'&&Math.abs(dx)<20&&this.gate(m)<0){this.crash('脉冲灼伤');return}
      if(m.k==='C'){
        if(this.grounded&&Math.abs(dx)<36&&this.spawn.x<m.x){
          this.spawn={x:m.x,y:m.y,d:m.d};this.cp++
          this.hp=Math.min(this.hp+1,this.maxHp)
          this.score+=200;this.sound='coin';this.burst(this.x,this.y,green)
          this.say('信标 '+pad(this.cp)+' 已同步   /   +200')
        }
      }else if(!m.taken&&Math.abs(dx)<31&&Math.abs(this.y-m.cy)<40){
        m.taken=true;this.gems++;this.found++;this.streak++;this.best=Math.max(this.best,this.streak)
        this.score+=100*this.multiplier+10*Math.min(10,this.streak-1)
        this.burst(m.x,m.cy,amber);this.sound='coin'
      }
    }
    if(this.grounded&&this.d===this.map.d&&this.x>=this.map.end){
      this.score+=1000+this.hp*50;this.age=0
      this.phase=this.stage===4?'win':'dock';this.sound=this.phase==='win'?'win':'coin'
    }
  }
  bot():string[]{
    if(this.phase==='title')return ['Enter']
    if(this.phase==='dock')return this.age>=60?[this.stage%2?'Digit2':'Digit1']:[]
    if(this.phase!=='play')return []
    const keys=['ArrowRight']
    for(const m of this.map.marks){
      const ahead=m.x-this.x
      if(ahead>180)break
      if(ahead< -155)continue
      if(m.k==='G'&&ahead<=77&&ahead>48&&!(this.gate(m)>37))return []
      if(m.k==='F'&&ahead<=76&&this.d===m.d&&this.grounded)keys.push('KeyF')
      if(m.k==='V'&&((ahead<=145&&ahead>80&&this.d===m.d&&this.grounded)||(this.hover&&ahead<=-52)))keys.push('KeyF')
      if('JMS'.includes(m.k)&&this.grounded&&ahead<=86&&ahead>20)keys.push('Space')
    }
    return keys
  }
  snapshot():any {
    let shot=''
    if(['title','lose','win'].includes(this.phase))shot=this.phase
    else if(this.phase==='dock'&&this.stage===0)shot='upgrade'
    else if(this.phase==='play'){
      if(!this.stage&&this.x>220&&this.x<375)shot='descent'
      if(!this.stage&&this.d===-1&&this.x<700&&this.y<445&&this.y>242)shot='gravity'
      if(this.stage===1&&this.x>1200&&this.x<1370)shot='inverted'
      if(this.stage===2&&this.x>210&&this.x<404)shot='pulse'
      if(this.stage===3&&this.hover)shot='suspension'
      if(this.stage===4&&this.x>1490&&this.x<1680)shot='reactor'
    }
    return {phase:this.phase,shot,stage:this.stage+1,level:this.stage+1,x:Math.round(this.x),y:Math.round(this.y),
      end:this.map.end,hp:this.hp,maxHp:this.maxHp,score:this.score,gems:this.gems,checkpoint:this.cp,
      ticks:this.ticks,gravity:this.d,grounded:this.grounded,hover:this.hover,charge:this.charge,
      cooldown:this.cooldown,flips:this.flips,jumps:this.jumps,deaths:this.scars}
  }
  draw(p:any):void { paint(this,p) }
}


// A single rig for the poster, the diver and the decompression reports.
function diver(p:any,x:number,y:number,s:number,f:number,d:number,t:number,move:boolean,air:boolean){
  const X=(a:number)=>x+s*f*a,Y=(a:number)=>y+s*d*a
  const disc=(u:number,v:number,r:number,c:string)=>p.circle(X(u),Y(v),r*s,c)
  const oval=(u:number,v:number,w:number,h:number,c:string)=>p.ellipse(X(u),Y(v),w*s,h*s,c)
  const rod=(a:number,b:number,h:number,k:number,w:number,c:string)=>p.line(X(a),Y(b),X(h),Y(k),c,w*s)
  const poly=(a:number[],c:string)=>p.poly(a.map((v,i)=>i%2?Y(v):X(v)),c)
  const ink='#061323',shadow='#183754',metal='#427395',shell='#C5E7ED',hot='#FF833E'
  const leg=air?14:move?Math.sin(t*0.32)*15:0
  // Oxygen pod, insulated umbilical, trailing emergency ribbon.
  const flutter=7*Math.sin(t*.09)
  poly([-28,4,-85,1+flutter,-132,18+flutter,-171,10,-140,32,-92,23+flutter,-58,26,-26,17],hot)
  poly([-56,11,-90,10+flutter,-125,21+flutter,-90,16+flutter,-59,17],amber)
  rod(-51,-33,-64,19,34,ink);rod(-51,-32,-64,18,25,metal)
  rod(-58,-28,-67,10,5,ice)
  for(const side of [1,-1]){
    const a=side*15,b=side*(17+leg),h=air?49+side*10:56-Math.max(0,side*leg*.68)
    rod(a,22,b,h,26,ink);rod(a,27,b,h,16,side===1?metal:shadow)
    disc(b,h,14,ink);rod(b-10,h,b+17,h,17,ink)
    rod(b-9,h-2,b+11,h-2,9,side===1?shell:metal)
    rod(b-10,h+7,b+18,h+7,5,d===1?ice:violet)
  }
  rod(19,8,43,air?-8:27-leg,19,ink);disc(43,air?-8:27-leg,11,amber)
  poly([-31,-7,21,-13,36,13,26,39,-26,39,-44,9],ink)
  poly([-27,-2,18,-5,28,15,19,31,-20,28,-35,9],metal)
  poly([-18,1,20,3,16,25,-6,24],shell)
  rod(0,12,14,12,8,ink);disc(10,12,3,ice)
  rod(-37,4,-44,24+leg,24,ink);rod(-37,1,-44,19+leg,17,shell)
  disc(-44,25+leg,12,ink);disc(-44,23+leg,8,hot)
  // Pressure helmet, ceramic bevels and copper brow.
  oval(-4,-32,58,48,ink);oval(-4,-35,53,41,metal)
  poly([-56,-42,-44,-64,-19,-76,5,-77,42,-62,49,-42,-39,-39],shell)
  poly([-37,-65,-19,-74,1,-74,-27,-62,-45,-48],white)
  rod(-27,-77,-32,-95,5,ink);disc(-32,-95,7,hot);disc(-33,-97,3,white)
  oval(13,-32,47,38,ink);oval(15,-34,42,33,hot);oval(17,-33,40,29,ink)
  oval(18,-34,36,25,'#0A3856')
  poly([-16,-35,-10,-48,6,-56,27,-57,46,-48,20,-45,-12,-26],'#147697')
  oval(2,-48,10,4,'#9DF5FF')
  oval(16,-30,5,10,ice);oval(39,-31,4,9,ice)
  disc(-43,-29,18,ink);disc(-43,-29,14,shell);disc(-43,-29,10,metal);disc(-43,-29,6,ice)
  rod(-18,-4,15,0,9,ink);rod(-12,-3,10,0,3,amber)
  if(s>1){
    for(let j=0;j<9;j++){
      const a=j*.46
      disc(-50-25*Math.sin(a),-14+21*Math.cos(a),6,ink)
      disc(-50-25*Math.sin(a),-15+21*Math.cos(a),3,metal)
    }
    for(const a of [-2.25,-1.4,-.7,.65,1.7,2.3])disc(13+45*Math.cos(a),-32+35*Math.sin(a),2,white)
    rod(-14,34,20,34,4,hot)
  }
}
const palettes=[
 ['#154C68','#1A94AB','#092840','#557B96'],
 ['#293C6C','#487DCE','#101E3C','#7F94D0'],
 ['#104A55','#21ADA2','#072837','#448F9C'],
 ['#382E61','#906AC6','#1A193C','#907BCC'],
 ['#163754','#2C81AC','#081A30','#BB647D']
]
function ocean(g:Game,p:any,cam:number,poster:boolean){
  const t=g.frame,[deep,lit,rock,trim]=palettes[g.stage]
  p.rect(0,0,1280,720,deep)
  for(let i=0;i<10;i++)p.ellipse(790,95,1100-i*91,679-i*56,lit+'23')
  for(let i=0;i<6;i++){
    const x=i*280+80+Math.sin(t*.009+i)*28
    p.poly([x,0,x+72+i*10,0,x-105,627,x-360,627],'#A7FFFF0B')
  }
  for(let i=0;i<2;i++){
    const off=cam*(.05+i*.12),a=[-200,720]
    for(let j=-2;j<18;j++){
      const h=Math.floor(off/98)+j
      a.push(98*j-mod(off,98),427+i*92+78*Math.sin(h*2.11)+Math.cos(h*.83)*75)
    }
    a.push(1600,720);p.poly(a,rock+(i?'AE':'5F'))
  }
  // Deep trawler silhouette with an angled search light.
  const u=mod(907-cam*.16+t*.095,1900)-220,v=(poster?214:312)+18*Math.sin(t*.013)
  p.poly([u+100,v+10,u+132,v+10,u+440,v+210,u+205,v+211],'#A6FAFF12')
  p.ellipse(u,v,152,29,rock+'CE')
  p.poly([u-100,v,u-177,v-38,u-166,v+35,u-103,v+8],rock)
  p.poly([u-35,v-9,u-23,v-56,u+18,v-56,u+32,v-12],rock)
  p.line(u-18,v-50,u-18,v-80,rock,5)
  p.line(u-18,v-80,u-4,v-80,rock,5);p.circle(u-2,v-80,3,red)
  for(let i=0;i<8;i++)p.rect(u+14*i,v-5,8,4,i===7?amber:trim,1)
  for(let i=0;i<10;i++){
    const x=mod(773+i*41-t*.47-cam*.21,1440)-70,y=244+Math.sin(i*2.1+t*.02)*31+i*6
    p.poly([x-12,y,x+4,y-5,x+16,y+5,x+16,y-6,x+4,y+4],rock+'AC')
  }
  for(let i=0;i<3;i++){
    const x=mod(245+i*570-cam*.44,1710)-175
    p.line(x-40,0,x-66,630,rock+'70',11)
    p.rect(x-15,0,40,720,rock+'9A')
    p.rect(x-11,0,5,720,trim+'45')
    p.poly([x-130,0,x+142,0,x+15,232,x-8,232],rock+'A8')
    for(const y of [230,455]){
      p.rect(x-22,y,54,23,rock)
      p.rect(x-15,y+4,34,3,trim)
      p.circle(x+11,y+13,3,amber)
    }
    p.line(x,447,x-47,533,rock,12)
  }
  for(let i=0;i<(poster?45:26);i++){
    const x=mod(739*i+Math.sin(t*.015+i)*22-cam*.61,1290),y=mod(i*211-t*(.23+i%5*.1),740)
    p.circle(x,y,i%4+.8,'#ABFBFF50')
    if(i%4===3)p.circle(x+.5,y+.5,2.4,deep)
  }
  for(let j=0;j<5;j++)p.rect(0,535+j*40,1280,185-j*40,'#020C2052')
}
function ring(p:any,x:number,y:number,r:number,c:string,n:number,w:number,rot:number=0){
  for(let i=0;i<n;i++){
    const a=rot+Math.PI*2*i/n,b=a+Math.PI*1.48/n
    p.line(x+Math.cos(a)*r,y+Math.sin(a)*r,x+Math.cos(b)*r,y+Math.sin(b)*r,c,w)
  }
}
function poster(g:Game,p:any){
  const t=g.frame,main=g.phase==='title',win=g.phase==='win',dock=g.phase==='dock'
  const tone=main?ice:dock?amber:win?green:red
  ocean(g,p,0,true)
  p.poly([0,0,785,0,570,720,0,720],'#031626C8')
  p.poly([0,0,700,0,477,720,0,720],'#031223AE')
  p.poly([1280,261,1280,720,871,720],'#061626BF')
  const x=947,y=349+12*Math.sin(t*.04)
  p.circle(x,352,274,tone+'13');p.circle(x,352,241,'#06172A79')
  ring(p,x,352,252,tone+'83',36,3,t*.003)
  ring(p,x,352,228,tone+'49',16,11,-t*.006)
  for(const q of [-1,1]){
    p.line(x+q*213,352,x+q*303,352,tone,2)
    p.rect(x-5,352+q*249-5,10,10,tone)
  }
  p.poly([x-34,y-90,478,127,382,395],ice+'0F')
  diver(p,x,y+33,2.18,-1,1,t,true,true)
  for(let i=0;i<14;i++){
    const a=i*1.1+t*.012,b=166+55*Math.sin(i)
    p.circle(x+b*Math.cos(a),y+b*Math.sin(a),i%5+1,white+'AA')
  }
  p.rect(0,0,1280,54,navy);p.rect(0,665,1280,55,navy)
  for(let i=0;i<28;i++)p.line(44+i*44,664,44+i*44,658-(i%4?0:7),mute,2)
  p.rect(54,21,31,11,tone,2);p.rect(91,21,9,11,tone,2)
  p.text('HADAL   /   07      海渊救援队',118,27,16,white,'left')
  p.text('N E R E I D     •     '+('0000'+g.spec.depth).slice(-4)+' M',1225,27,16,tone,'right')
  p.text('潜航员   栗子     /     K-07',951,614,16,white)
  p.text(main?'MAGNETIC  RESCUE     /     05  SECTORS':dock?'PRESSURE  LOCK     /     '+pad(g.stage+1)+'   CLEAR':win?'BLACK BOX     /     RECOVERED':'HULL  FAILURE     /     SIGNAL LOST',79,134,18,tone,'left')
  p.rect(79,162,52,5,tone)
  p.text(main?'极性深井':dock?'整备气闸':win?'黑匣回收':'信号中断',73,238,main?100:84,white,'left')
  p.text(main?'B R I N E   /   I N V E R S I O N':dock?'下潜目标     '+pad(g.stage+2)+'   '+tide[g.stage+1].name:win?'05    /    05        反应堆已停机':pad(g.stage+1)+'    /    '+g.spec.name+'      '+g.cause,80,321,main?26:24,tone,'left')
  if(main){
    p.text('潜入五层失压舱，带回母舰的黑匣子。',80,397,24,white,'left')
    p.text('翻转磁靴吸附对侧，沿轨收集金色盐晶。',80,438,19,'#A9CDDD','left')
  }else{
    p.text(stamp(g.ticks)+'     /     '+g.score+' 分     /     盐晶 '+g.gems+' 枚',80,388,24,white,'left')
    p.text(dock?'下一舱将回满耐压值，选择一项永久强化。':'翻转 '+g.flips+' 次     跳跃 '+g.jumps+' 次     失压 '+g.scars+' 次     最长连收 '+g.best,80,430,19,mute,'left')
  }
  const button=(a:number,y0:number,w:number,k:string,label:string,c:string)=>{
    p.poly([a,y0,a+w,y0,a+w-17,y0+60,a,y0+60],c)
    p.rect(a+10,y0+10,main?87:44,40,navy,5)
    p.text(k,a+(main?53:32),y0+30,main?19:23,c)
    p.text(label,a+(main?118:70),y0+29,22,navy,'left')
  }
  if(dock){
    button(80,492,266,'1','耐压上限 +2',ice)
    button(357,492,276,'2','晶体倍率 +1',amber)
  }else button(80,501,main?319:262,main?'ENTER':'R',main?'开启下潜   >>':'返回标题   >>',tone)
  p.text(dock?'当前耐压上限 '+g.maxHp+'      晶体倍率 ×'+g.multiplier+'      ENTER 默认选 1':'A / D    移动       SPACE    跳跃       F    翻转       P    暂停',54,692,17,white,'left')
  p.text('BRINE  INVERSION      //      15443',1225,692,15,mute,'right')
}


function rail(p:any,r:Rail,cam:number){
  const a=Math.max(-65,r.a-cam),b=Math.min(1345,r.b-cam),y=r.y,d=r.d,c=d===1?ice:violet
  if(b<=a)return
  const w=b-a
  p.poly([a,y,b,y,b,y+d*38,b-24,y+d*60,a+24,y+d*60,a,y+d*38],navy)
  p.rect(a,Math.min(y,y+41*d),w,41,'#274059')
  p.rect(a,Math.min(y+8*d,y+38*d),w,30,'#102437')
  for(let x=a+mod(r.a-cam-a,120);x<b-30;x+=120){
    const end=Math.min(b-5,x+106)
    p.poly([x+4,y+d*12,end,y+d*12,end-15,y+34*d,x+5,y+34*d],'#314E65')
    p.line(x+11,y+d*18,end-13,y+d*18,'#55758D',3)
    p.circle(x+11,y+27*d,3,navy)
    p.line(x+6,y+d*48,end-9,y+d*48,c+'80',3)
  }
  p.line(a,y,b,y,c+'32',19);p.line(a,y,b,y,c,5)
  for(const x of [a,b]){
    const s=x===a?1:-1
    p.line(x,y+d*5,x,y+d*36,'#7196AC',6)
    for(let i=0;i<3;i++)p.line(x+s*(10+i*10),y+d*3,x+s*(4+i*10),y+d*12,amber,5)
  }
}
function portal(p:any,x:number,y:number,d:number,c:string,large:boolean,t:number){
  const h=large?84:50,u=y-d*h,w=large?58:27
  p.ellipse(x,u,w+19,h+14,c+'1F');p.ellipse(x,u,w+6,h+6,navy)
  p.ellipse(x,u,w,h,c);p.ellipse(x,u,w-5,h-5,'#164757')
  p.ellipse(x,u,w-10,h-9,'#082537')
  for(let j=0;j<3;j++){
    const v=y-d*mod(t*1.5+j*h*.57,1.8*h)
    p.line(x-w*.55,v,x+w*.55,v,c+'95',2)
  }
  for(const q of [-1,1]){
    p.line(x+q*w,y,x+q*w,u,navy,10)
    p.line(x+q*w,y-d*5,x+q*w,u,c,4)
  }
  if(large){
    p.poly([x-20,u-25,x+4,u-25,x+25,u,x+4,u+25,x-20,u+25,x+1,u],c)
    p.text('出 舱',x,u-d*109,18,c)
  }else{
    p.circle(x,u,12,c)
    p.line(x-6,u,x+6,u,navy,4);p.line(x,u-6,x,u+6,navy,4)
  }
}
function gem(p:any,x:number,y:number,t:number){
  const h=y+Math.sin(t*.085+x*.003)*3
  p.circle(x,h,24,'#FFBA261B');p.circle(x,h,18,'#FFCC4235')
  p.poly([x,h-16,x+12,h,x,h+16,x-12,h],navy)
  p.poly([x,h-13,x+9,h,x,h+13,x-9,h],amber)
  p.poly([x,h-13,x,h+1,x-9,h],white)
  p.poly([x,h+1,x+9,h,x,h+13],'#F48028')
}
function obstacle(g:Game,p:any,m:EventMark,cam:number){
  const x=m.x-cam,y=m.y,d=m.d,t=g.frame,k=m.k,c=d===1?violet:ice
  if(k==='F'||k==='V'){
    const v=k==='V'
    const a=v?x-145:x-76
    if(v){
      p.rect(x-208,327,416,66,'#62EEFF20',29)
      for(let j=0;j<11;j++){
        const u=x-199+mod(j*37+t,396)
        p.line(u,333,u+17,333,ice,3);p.line(u,387,u+17,387,ice,3)
      }
      p.rect(x+25,330,91,60,ice+'40',5)
      p.text('F',x+68,360,26,white)
      p.text('过中线再翻转',x+74,360+d*54,16,white)
    }
    p.rect(a-38,Math.min(360,y),76,Math.abs(y-360),c+'1A')
    for(let i=0;i<3;i++){
      const h=y-d*(41+mod(t*1.2+i*36,106))
      p.poly([a-18,h,a,h-d*12,a+18,h,a+18,h+d*7,a,h-d*5,a-18,h+d*7],c)
    }
    p.line(a-32,y,a+31,y,c,9)
  }else if(k==='S'){
    p.line(x-36,y,x+36,y,red,9)
    for(let j=-1;j<=1;j++){
      const a=x+22*j
      p.poly([a-12,y,a,y-39*d,a+12,y],red)
      p.poly([a-8,y-d*7,a,y-37*d,a+1,y-12*d],'#FFE1C6')
    }
  }else if(k==='M'){
    const a=g.mine(m)-cam,v=y-d*35
    p.line(x-42,y-3*d,x+42,y-3*d,red,6)
    p.circle(a,v,36,red+'29')
    ring(p,a,v,22,red,8,6,t*.045)
    p.circle(a,v,20,navy);p.circle(a,v,14,'#AC2F43')
    p.rect(a-13,v-6,26,12,navy,5)
    p.circle(a+6*Math.sin(t*.08),v,5,amber)
  }else if(k==='G'){
    const left=g.gate(m),ok=left>0,ink=ok?green:red
    const top=d===1?140:y,bot=d===1?y:580
    if(!ok){
      p.rect(x-18,top,36,bot-top,red+'33')
      p.line(x,top,x,bot,red,10);p.line(x,top,x,bot,'#FFE9D2',3)
    }else for(let i=0;i<10;i++)p.line(x,top+(bot-top)*i/10,x,top+(bot-top)*i/10+12,green+'7A',3)
    for(const v of [top,bot]){
      p.rect(x-28,v-14,56,28,navy,5);p.rect(x-21,v-6,42,12,ink,3)
    }
    p.rect(x-73,264,146,43,navy,8)
    p.text((ok?'通行  ':'等待  ')+(Math.abs(left)/60).toFixed(1)+' s',x,281,17,ink)
    p.rect(x-60,297,120*Math.abs(left)/(ok?g.open:g.period-g.open),4,ink)
  }else if(k==='C'){
    portal(p,x,y,d,g.spawn.x>=m.x?green:ice,false,t)
    p.text(g.spawn.x>=m.x?'已同步':'存档信标',x,y-d*127,16,green)
  }else if(k==='J'){
    for(let j=-1;j<=1;j++)p.circle(x+j*34,y-d*(97-Math.abs(j)*17),3,white)
  }
  if(!m.taken&&k!=='C')gem(p,x,m.cy,t)
  if('FVSJM'.includes(k)){
    const flip=k==='F'||k==='V',a=x-(k==='V'?145:flip?76:86),h=y+d*27
    p.rect(a-37,h-15,74,30,navy,4)
    p.rect(a-33,h-12,66,24,flip?c:amber,4)
    p.text(flip?'F':'空 格',a,h,16,navy)
    if(!flip)p.line(a-25,y,a+24,y,amber,7)
  }
}
function hud(g:Game,p:any){
  const hue=g.d>0?ice:violet
  p.rect(0,0,1280,96,'#031224F2')
  p.rect(0,0,9,96,hue)
  p.text('0'+(g.stage+1)+'  /  05',36,25,17,hue,'left')
  p.text(g.spec.name,34,60,26,white,'left')
  p.text('耐压   '+pad(g.hp)+' / '+pad(g.maxHp),240,29,17,white,'left')
  for(let i=0;i<g.maxHp;i++)p.rect(240+i*16,52,12,17,i>=g.hp?'#284157':g.hp<3?red:ice,2)
  p.text('磁靴    '+(g.d===1?'下吸':'上吸'),502,29,17,hue,'left')
  p.text(g.hover?'悬浮  /  F 返回':g.cooldown?'冷却 '+(g.cooldown/60).toFixed(1)+'s':g.charge?'F   可翻转':'等待吸附',502,60,20,white,'left')
  gem(p,720,46,g.frame)
  p.text('盐晶  ×'+g.multiplier,751,28,16,amber,'left')
  p.text(pad(g.found)+' / '+pad(g.map.marks.filter(m=>m.k!=='C').length),751,60,22,white,'left')
  p.text('积分   /   连收 '+g.streak,916,28,16,mute,'left')
  p.text(('000000'+g.score).slice(-6),916,60,24,white,'left')
  p.text('潜航时间',1236,28,16,mute,'right')
  p.text(stamp(g.ticks),1236,60,26,white,'right')
  p.rect(0,93,1280,4,'#21374D')
  p.rect(0,93,1280*Math.min(1,g.x/g.map.end),4,hue)
  for(const m of g.map.marks)if(m.k==='C')p.circle(1280*m.x/g.map.end,95,6,g.spawn.x>=m.x?green:mute)
  p.rect(0,636,1280,84,'#041323F7')
  p.text('A / D   移动       空格   跳跃       F   翻转       P   暂停',32,678,17,white,'left')
  p.rect(481,656,2,44,'#2C475C')
  let hint=g.spec.hint
  const next=g.map.marks.find(m=>m.x>g.x-24)
  if(g.hover)hint='越过盐晶中线后，在亮框内再按 F 返回原轨'
  else if(!next)hint='沿轨抵达绿色气闸，结束本舱潜航'
  else if(next.k==='G')hint='红闸前松开方向键，绿灯亮起后立刻通过'
  else if(next.k==='J')hint='在黄色标线处按空格，保持方向越过断轨'
  else if(next.k==='C')hint='贴轨经过信标存档，恢复 1 点耐压'
  else if(next.k==='V')hint='亮条处按 F 进入悬带，过中线再按一次 F'
  else if('MS'.includes(next.k))hint='在黄色标线处按空格跳过'+(next.k==='S'?'尖刺':'巡雷')+'，别松方向键'
  else if(next.k==='F')hint='在发光箭头处按 F 换轨，保持向右移动'
  p.text(g.notice?g.popup:hint,512,678,18,g.notice?g.flash?red:green:hue,'left')
  p.text('− '+g.spec.depth+' m',1245,678,20,mute,'right')
}
function paint(g:Game,p:any){
  if(g.phase!=='play'&&g.phase!=='pause'){poster(g,p);return}
  const cam=clamp(g.x-357,0,g.map.end-982)+(g.flash?Math.sin(g.frame*1.8)*g.flash*.24:0)
  const x=g.x-cam,y=g.y,hue=g.d===1?ice:violet
  ocean(g,p,cam,false)
  for(const r of g.map.rails)rail(p,r,cam)
  if(g.map.end-cam<1380)portal(p,g.map.end-cam,g.map.y,g.map.d,green,true,g.frame)
  for(const m of g.map.marks)if(m.x>cam-215&&m.x<cam+1495)obstacle(g,p,m,cam)
  if(!g.grounded){
    for(let i=g.trail.length-1;i>=0;i--){
      const [a,b]=g.trail[i]
      p.circle(a-cam,b,17-i,hue+'40')
    }
  }
  if(g.ripple)ring(p,x,y,72-2*g.ripple,hue+'94',12,3,g.ripple*.07)
  for(const s of g.sparks)p.line(s.x-cam,s.y,s.x-cam-s.vx*1.7,s.y-s.vy*1.7,s.c,Math.min(4,s.t/3))
  p.poly([x+g.face*16,y-7*g.d,x+g.face*209,y-47*g.d,x+g.face*205,y+26*g.d],ice+'17')
  diver(p,x,y+g.d*4,.315,g.face,g.d,g.frame,Math.abs(g.vx)>0.5,!g.grounded)
  if(g.flash)p.rect(0,0,1280,720,red+'18')
  hud(g,p)
  if(g.phase==='pause'){
    p.rect(266,223,748,254,navy,16)
    p.text('潜航暂停',640,282,36,white)
    p.text(g.spec.hint,640,350,21,ice)
    p.text('P   /   ESC     继续',640,414,20,amber)
  }
}

