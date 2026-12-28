'use strict'
const offshore=new Image()
offshore.src='art/gale.png'
const crest=new Image()
crest.src='art/breaker.png'
let weather=null
const bank=document.createElement('canvas')
bank.width=1600;bank.height=420
offshore.onload=()=>{
  const ctx=bank.getContext('2d')
  ctx.drawImage(offshore,0,0,offshore.naturalWidth*.72,offshore.naturalHeight*.46,0,0,1600,420)
  const fog=ctx.createLinearGradient(0,90,0,400)
  fog.addColorStop(0,'white');fog.addColorStop(1,'transparent')
  ctx.globalCompositeOperation='destination-in'
  ctx.fillStyle=fog;ctx.fillRect(0,0,1600,420)
}
function pail(full){
  path('M-20 18 Q-17 -13 0 0 Q19 -12 20 18',null,ink,3)
  path('M-21 14 L-16 40 Q0 46 16 40 L21 14Z','#d69432')
  for(let j=-4;j<=4;j++)line(j*4.5,16,j*3.5,40,j<0?'#804825aa':'#fff0bc96',1.4)
  path('M-17 25 Q0 31 17 25',null,cream,4)
  dot(0,14,22,5,full?'#7fe1e3':'#b25a29',ink)
  if(full)line(-14,14,11,13,cream,2)
}
function spade(){
  line(0,-10,0,22,ink,8);line(0,-10,0,22,'#ffc355',5)
  path('M-10 18 H10 Q14 34 0 42 Q-14 35 -10 18Z',red)
  path('M-8 21 Q-9 32 0 39 L-4 21Z','#702925',null)
  line(0,21,0,31,cream,2)
  path('M0 -7 Q-18 -21 0 -21 Q18 -21 0 -7Z',null,ink,3)
}
function sandPile(left,right,height){
  at(left,3,(right-left)/100,()=>{
    c.scale(1,height*100/(right-left)/42)
    path('M0 0 Q15 -8 29 -26 Q45 -46 61 -39 C78 -34 89 -9 100 0 Q50 7 0 0','#d2a36a','#825438',1.3)
    path('M8 -3 Q38 -49 60 -38 L48 -33 L43 -24 L30 -20Z','#f8d69a',null)
    path('M58 -37 Q79 -31 95 -2 L79 -6 L68 -20 L64 -19Z','#ad7647',null)
    for(let j=0;j<95;j++){
      const y=(j*13)%36,x=51+sin(7*j)*(43-y)
      dot(x,-y,1+j%3*.42,.72,j%3?'#845331a9':'#fff2c7')
    }
  })
}
function sandcastle(){
  dot(-8,1,44,10,'#81533766')
  for(const x of [0,-23,23])at(x,0,x?.72:1.24,()=>{
    path('M-17 0 L-14 -36 H14 L17 0 Q0 6 -17 0Z','#cd9458','#975732')
    path('M-17 0 L-14 -36 H-5 L-10 1Z','#925936',null)
    for(let j=0;j<44;j++)dot(13*sin(23*j),-j%34,.9,.55,j%2?'#8c582f':'#f9d18a')
    dot(0,-36,14,4,'#ffe1a5','#975732')
    path('M-5 1 V-11 Q0 -20 5 -11 V1Z','#864b32',null)
    line(9,-29,11,-6,'#f9c477',3)
  })
}
// Beach seconds. Keep the last rush fast even after a long build.
const stormBeats={warning:18,withdraw:34,still:43,crest:48,impact:60,
  calls:[21.8,31.2,40.3,47.4,51],lightning:[16,30.5,46]}
function beachFront(age){
  const ramp=(a,b)=>ease((age-a)/(b-a))
  const lull=ramp(34,41)*(1-ramp(43,49))
  const squall=ramp(19,24)*(1-ramp(25,29))
  return {
    storm:ramp(0,41),
    rain:(.18*ramp(3,11)+.52*ramp(11,23)+.21*ramp(24,33)+.09*ramp(43,49))*(1-.89*lull),
    wind:(.35*ramp(6,16)+.52*ramp(17,32)+.13*ramp(42,49))*(1-.94*lull),
    // A cross-shore gust backs through vertical, then veers hard inland.
    direction:(1-.88*ramp(0,4)+.78*ramp(9,17)-1.68*squall+.22*ramp(26,32))*(1-.85*lull),
    surge:ramp(6,32),ebb:ramp(stormBeats.withdraw,stormBeats.still),
    flash:Math.max(...stormBeats.lightning.map(at=>max(0,1-abs(age-at)*4)))
  }
}
function startStorm(){
  if(weather||alone)return
  if(!running)toggle()
  replyAt=Infinity
  weather={age:0,sea:false,ebb:0,next:0,reach:0}
  if(child.load){
    shells.push({...child.load,x:child.x+24*child.face,y:child.y})
    child.load=null
  }
  child.bend=0
  call=null
  for(const a of Object.values(words))a.pause()
}

function launch(){
  keys.clear();goal=null;call=null
  weather={age:0,sea:true,projection:swimProjection(),x:112,v:0,last:-2,reach:.76,breath:1,tools:[false,false],land:0,strength:1,flail:-2}
}
// The same long swell carries the body, resists a stroke and changes
// how long the arm takes to come forward again.
function swellPhase(x){return x*.011+t*2.3}
function undertow(x){
  const channel=ease((x-310)/300)*(1-ease((x-1000)/300))
  return (.46+.54*channel)*(.5+.5*cos(swellPhase(x)))
}
function act(){
  const w=weather
  if(!w?.sea)return play()
  if(w.land||w.sunk)return
  const gap=w.age-w.last
  if(gap<.32){w.flail=w.age;return}
  const reach=gap/w.reach
  const catchWater=ease((reach-.62)/.37)
  const current=undertow(w.x)
  if(reach<.83)w.flail=w.age
  w.last=w.age
  w.strength=.12+.88*catchWater
  w.reach=.68+.22*current
  w.v+=162*w.strength*(1-.22*current)
  w.breath=min(1,w.breath+.215*catchWater)
}
function landfall(w){
  if(!trailBird.found)trailBird={x:480,y:811,flight:null}
  landedAt=t;alone=true;weather=null;recovered=w.tools.slice()
  child.x=1080;child.y=624;child.face=-1;child.phase=0
  shells=[{x:745,y:714,i:gifts[0]?.i??0}]
  tracks=[];mounds=[];rings=[];spray=[];keys.clear();goal=call=null
}
// The shingle continues underwater. Once the child can plant their feet,
// the spent stroke becomes a few steps through progressively shallower water.
const footingX=1340, dryX=1450, wadeTime=2.6
function advanceStorm(dt){
  const w=weather
  w.age+=dt
  if(!w.sea){
    const a=w.age
    const front=beachFront(a)
    w.ebb=front.ebb;w.surge=front.surge
    w.reach+=dt*4*(Number(distance(home)<96)-w.reach)
    const cues=stormBeats.calls
    if(a>=cues[w.next]){
      if(distance(home)>115)say('elo')
      w.next++
    }
    if(surf){
      const hush=1-w.ebb,roar=ease((a-44)/14)
      surf.gain.value=.004+hush*(.06+.13*front.surge)+.36*roar
      const thunder=delay=>a<delay?0:Math.exp(-1.3*(a-delay))*(.61+.22*sin(18*a))
      rumble.gain.value=.18*front.wind*hush+thunder(17.5)+thunder(31.4)+thunder(46.5)+.72*roar
    }
    if(a>=stormBeats.impact){launch();return true}
    return false
  }
  if(rumble)rumble.gain.value=.65*(1-ease(w.age/2))
  if(surf)surf.gain.value=.06+.2*(1-limit(w.land/4))+.05*sin(t*2)
  if(w.land){
    w.land+=dt
    const progress=ease((w.land-.32)/(wadeTime-.5))
    w.x=w.footing+(dryX-w.footing)*progress
    if(w.land>=wadeTime)landfall(w)
    return true
  }
  if(w.sunk){w.sunk+=dt;if(w.sunk>2.3)launch();return true}
  const current=undertow(w.x)
  const decay=Math.exp(-2.15*dt)
  // Integrate the impulse exactly so low frame rates don't cost distance.
  const travel=w.v*(1-decay)/2.15-dt*(16+54*current)
  const previousX=w.x
  w.x=max(96,w.projection.advance(w.x,travel))
  w.v*=decay
  for(let i=0;i<2;i++){
    if(!w.tools[i]&&abs(w.x-driftX(i))<52*swimScale(w.x)/w.projection.mean&&w.age-w.last<.66)w.tools[i]=true
  }
  // Resolve contact before testing exhaustion, even on a receding swell.
  if(max(previousX,w.x)>=footingX){
    w.land=.01;w.footing=w.x=min(dryX,max(previousX,w.x))
    w.lift=w.strength*17*sin(PI*limit((w.age-w.last)/w.reach))
    recovered=w.tools.slice()
    Object.assign(child,{face:1,back:false,load:null,water:false,bend:0,wet:false,vx:0,vy:0})
  }else{
    w.breath-=dt*(.19+.055*current)
    if(w.breath<=0)w.sunk=.01
  }
  return true
}
function driftX(i){return 460+i*488+36*sin(t*1.4+i)}
// Project one diagonal course from the foreground to the sand.
// Individual swells move the swimmer vertically without changing depth.
function course(x){
  return 793-(x-112)*(245/1338)
}
function swimScale(x){return beachScale({y:course(x)})}
// Integrate dx/distance = scale(x)/mean. Scale changes linearly along
// this course, so the logarithmic mean preserves the total swim distance.
function swimProjection(){
  const start=swimScale(112),end=swimScale(1450)
  const slope=(end-start)/1338,mean=(end-start)/Math.log(end/start)
  return {mean,advance(x,distance){
    return x+swimScale(x)*Math.expm1(slope*distance/mean)/slope
  }}
}
function waveY(x){
  const amp=limit((1450-x)/540)*swimScale(x)
  const chop=sky?sky.chop*7*sin(x*.087+sky.drift*.09+t*2):0
  return course(x)+amp*(29*sin(swellPhase(x))+15*sin(x*.023+t*2.7)+5*cos(x*.048+t*3)+chop)
}
function rain(power){
  if(!power)return
  c.save()
  const crosswind=455*sky.crosswind
  const streak=ease((power-.24)/.62)
  // Increase the number of drops first. Only driving rain draws long strokes.
  const count=8*ease(power/.04)+512*power**1.45
  for(let i=0;i<count;i++){
    c.globalAlpha=limit(count-i)*(.84+.16*power)
    const speed=690+i%6*65
    const x=(i*263+1800-sky.rainTravel)%1800-60
    const y=(i*89+t*speed)%980-65
    const length=(.033+.004*(i%3))*streak
    if(streak<1){
      const r=(2.1+i%3*.35)*(1-.74*streak)
      dot(x,y,r,r*1.42,'#21425e99')
      dot(x-.5,y-.7,r*.73,r*1.1,'#effbf4ed')
    }
    if(streak)line(x,y,x-crosswind*length,y+speed*length,'#d4f2ef66',1+i%2*.6)
  }
  c.restore()
}
function drawWeather(){
  const w=weather,a=w.age
  if(w.sea){
    c.fillStyle='rgba(236,243,214,'+limit(1-a*1.3)+')';c.fillRect(0,0,1600,900)
    if(w.sunk){
      c.fillStyle='rgba(5,24,43,'+limit(w.sunk*.8)+')';c.fillRect(0,0,1600,900)
    }
    return
  }
  if(!lit){
    if(offshore.naturalWidth){
      c.save();c.globalAlpha=sky.storm*.95
      c.drawImage(bank,0,0);c.restore()
    }
    const flash=sky.flash
    c.fillStyle='rgba(234,242,245,'+flash*.37+')';c.fillRect(0,0,1600,900)
  }
  // A distant dark line precedes the visible crest.
  if(a<39)return
  c.save();c.globalAlpha=ease((a-39)/6)
  const swell=limit((a-40)/10)
  let ridge='M375 473'
  for(let x=375;x<=1610;x+=4){
    const rise=limit((x-375)/290)
    const y=473-rise*(22+26*swell+6*sin(x*.009+t)+3*cos(x*.026+t*2)+sin(x*.14+t*4))
    ridge+=' L'+x+' '+y
  }
  c.clip(new Path2D(ridge+' V490 H375Z'))
  const fade=c.createLinearGradient(0,425,0,485)
  fade.addColorStop(0,'#102c43');fade.addColorStop(1,'#102c4300')
  c.fillStyle=fade;c.fillRect(375,399,1230,90)
  for(let j=0;j<8;j++){
    c.save();c.translate(-j*4,j*2)
    path(ridge,null,j?'#91b9bb45':'#ffeed4cc',1.6)
    c.restore()
  }
  c.restore()
  const {crest,impact}=stormBeats
  if(a>crest){
    const u=limit((a-crest)/(impact-crest-.3))
    breaker(u*(.44+.56*u))
  }
  if(a>impact-.85){c.fillStyle='rgba(236,243,214,'+limit((a-impact+.85)/.85)+')';c.fillRect(0,0,1600,900)}
}
function ease(n){
  const u=limit(n)
  return u*u*(3-2*u)
}
function guardian(front=false){
  const {age,reach}=weather,a=age-stormBeats.warning
  const stand=ease((a-.45)/1.3),steps=ease((a-1.7)/2.2)
  const x=198+40*steps,y=571+65*steps
  const crouch=reach*stand
  const lean=stand*(.16+.13*crouch)
  const stride=sin(steps*PI*4)*14
  const height=124+48*stand-56*crouch
  const size=1.06-.14*steps
  const handX=(child.x-x)/size+12,handY=(child.y-y-63*beachScale(child))/size
  const beckon=call?.end>t?sin(t*12):0
  at(x,y,size,()=>{
    const head=lean*height
    const elbow=head+27
    const ex=elbow+(25+9*beckon)*(1-crouch)+(handX-elbow)*crouch
    const ey=-height+66-26*stand-20*beckon+crouch*(handY+height-40)
    if(!front){
      for(const i of [-1,1]){
        line(i*10,-49,i*(13+stride),-5,ink,14)
        dot(i*(13+stride)+5,-4,13,4,skin,ink)
      }
      path(`M${head-16} ${-height+14} Q-33 ${-height+49} -36 -19 Q-8 -8 34 -19 L${head+18} ${-height+18}Z`,'#324e64')
      for(let j=0;j<3;j++)line(-31,-21-j*6,28,-25-j*6,'#899ea6',1)
      at(head,-height,1,()=>{
        dot(0,0,22,24,skin,ink);dot(-18,-15,14,13,ink)
        path('M-15 19 Q-37 -6 -16 -22 Q6 -36 24 -8 Q10 -2 -4 -6 L-10 15Z',ink)
        dot(13,2,1.7,2,ink);line(8,-4,17,-2)
        dot(15,12,3,call?.end>t?4:1,ink)
      })
    }
    if(front===(crouch<.5)){
      const length=hypot(ex-elbow,ey+height-58)||1
      const fraction=min(1,45/length)
      const hx=elbow+fraction*(ex-elbow),hy=(1-fraction)*(58-height)+fraction*ey
      line(elbow,-height+58,hx,hy,ink,14);line(elbow,-height+58,hx,hy,skin,10)
      dot(hx,hy,7,7,skin,ink)
      path(`M${head-16} ${-height+30} q14 -16 31 3 l25 24 -20 15 -33 -19Z`,'#496d80')
      swallow(head+3,-height+43,.44)
    }else if(front&&hypot(ex-elbow,ey+height-58)<46){
      line(ex-35,ey-6,ex,ey,ink,14);line(ex-35,ey-6,ex,ey,skin,10)
      dot(ex,ey,7,7,skin,ink)
    }
  })
}
// Keep the carved outline of the breaker while the light crosses its face.
const waveBlock=document.createElement('canvas')
waveBlock.width=1774;waveBlock.height=887
const waveInk=waveBlock.getContext('2d')
let lastWash=-Infinity
function lightBreaker(left,scale){
  // The broad wash moves much more slowly than the crest and spray.
  // Reuse the full-resolution print between changes in light.
  if(t>=lastWash&&t-lastWash<.12)return waveBlock
  lastWash=t
  const ctx=waveInk
  ctx.globalCompositeOperation='copy'
  ctx.drawImage(crest,0,0,1774,887)
  ctx.globalCompositeOperation='source-atop'
  const light=ctx.createLinearGradient(0,0,1774,225)
  for(let i=0;i<=12;i++){
    const amount=shadeAt(left+scale*i*1774/12,490)*.24
    light.addColorStop(i/12,'rgba(12,34,60,'+amount+')')
  }
  ctx.fillStyle=light;ctx.fillRect(0,0,1774,887)
  ctx.fillStyle=grain;ctx.fillRect(0,0,1774,887)
  return waveBlock
}
function breaker(u){
  if(!crest.naturalWidth)return
  const plunge=limit((u-.61)/.39)
  const scale=.46+.78*u
  const base=490+370*u*u+145*plunge
  const left=1600-1774*scale+165*(1-u)
  const top=base-765*scale+220*plunge*plunge
  const front=x=>base+13*sin(.019*x+t*3)+6*cos(.047*x-t*4)+3*sin(.125*x+t*7)
  c.save()
  c.globalAlpha=limit(u*8)
  // Let the rushing edge cut across the lower portion of the engraved sea.
  c.beginPath();c.moveTo(0,0);c.lineTo(1600,0)
  for(let x=1600;x>=0;x-=4)c.lineTo(x,front(x))
  c.closePath();c.clip()
  // Taper the advancing tongue of water into the existing shoreline.
  if(left>0){
    c.beginPath();c.moveTo(left+15,front(left+15))
    for(let dx=15;dx<=210;dx+=3){
      c.lineTo(left+dx,front(left+dx)-(dx-15)*(.86+.1*sin(dx*.33)))
    }
    c.lineTo(left+210,front(left+210)-188);c.lineTo(left+92,front(left+210)-240);c.lineTo(left+92,0);c.lineTo(1600,0);c.lineTo(1600,1100)
    c.lineTo(left+15,1100);c.closePath();c.clip()
  }
  // Keep the water behind the front as the crest folds down.
  if(offshore.naturalWidth&&u>.47){
    c.save()
    c.globalAlpha=limit((u-.47)*6)
    const h=522-93*limit((u-.47)*3)
    c.beginPath();c.moveTo(0,950)
    for(let x=0;x<=1600;x+=5)c.lineTo(x,h+14*sin(x*.018+t*4)+5*cos(x*.05+t*6))
    c.lineTo(1600,950);c.clip()
    c.drawImage(offshore,0,415,offshore.width,offshore.height-415,0,390,1600,540)
    c.restore()
  }
  c.drawImage(lit?lightBreaker(left,scale):crest,left,top,1774*scale,887*scale)
  c.restore()
  // The lip throws spray ahead of the wave. The drops accelerate downward.
  for(let i=0;i<590;i++){
    const f=(i*.618+t*(.71+.19*sin(i*17)))%1
    const nozzle=i%3
    const x=[240,445,635][nozzle]+56*sin(i*39)
    const y=[433,456,410][nozzle]+37*cos(i*7)
    const X=left+scale*(x-f*(145+95*sin(i*31)+sky.wind*32))
    const Y=top+scale*(y-f*(130+125*cos(i*13))+450*f*f)
    if(Y<front(X))dot(X,Y,scale*(1+i%3),scale*(1+i%4),'#fff2d5cd')
  }
  for(let i=0;i<850;i++){
    const x=(i*331.3+t*54)%1600
    if(x<left+12)continue
    const f=sin(i*75+t*3)
    dot(x,front(x)+f*(4+i%10),2+i%6,1+i%4,'#fff0d9c9')
  }
}
function drawOffshore(){
  const w=weather
  if(!lit){
    if(offshore.naturalWidth)c.drawImage(offshore,0,0,1600,900)
    else {c.fillStyle=ink;c.fillRect(0,0,1600,900)}
  }
  rain(.76*(1-limit(w.land/1.25)))
  if(!lit){
    const wash=5*sin(t*3)
    const beach=`M1605 496 Q1550 501 1520 516 Q${1420+wash} 538 1450 551 Q1495 568 1478 574 Q1510 567 1605 544`
    path(beach,'#d7ab71',null)
    path(beach,null,'#fff2ccaa',3)
  }
  const stand=ease(w.land/.69)
  const x=w.x,y=waveY(x)
  const stroke=limit((w.age-w.last)/w.reach)
  const depth=(1-w.breath)*47+limit(w.sunk||0)*90
  const size=swimScale(w.x)
  c.save();c.globalAlpha=1-ease((w.land-1.4)/1.1)
  // Reveal the live water below the moving surface by clipping the
  // swimmer, tools and driftwood together. Leave the landing figure intact.
  let edge='M0 '+waveY(0)
  for(let X=4;X<=1600;X+=4)edge+=' L'+X+' '+waveY(X)
  c.save()
  c.clip(new Path2D(edge+' V0 H0Z'))
  if(w.land){
    c.globalAlpha=1
    // Match the last head position, then reveal waist, knees and feet.
    const progress=limit((x-w.footing)/max(1,dryX-w.footing))
    const submerged=(72+depth-w.lift)*(1-stand)+stand*(1-progress)*46
    const walker={...child,x:x-4*size,y:y+submerged*size,
      phase:(x-w.footing)*.16,vx:90*sin(progress*PI)}
    kid(size,walker,{})
    c.globalAlpha=1-ease((w.land-1.4)/1.1)
  }
  if(!w.land)for(let i=0;i<2;i++){
    const X=w.tools[i]?x-size*(72+i*46):driftX(i)
    const S=swimScale(X)
    at(X,waveY(X)-40*S,1.34*S,()=>i?spade():pail(false),1,(i?1.03:-.32)+.4*sin(t*3+i))
  }
  for(let i=0;i<5;i++){
    const X=(i*313+219+t*29)%1390
    line(X-35,waveY(X)-4,X+36,waveY(X)+4,'#90613c',10)
    line(X-35,waveY(X)-7,X+36,waveY(X)+1,'#dfb47b',2)
  }
  if(!w.land)at(x,y+depth*size,size,()=>{
    const lift=sin(stroke*PI)*17*w.strength
    const roll=.12*sin(t*3)
    at(0,-39-lift,1,()=>{
      path('M-75 34 Q-49 -2 2 19 L-3 68 L-72 67Z',red)
      const reach=cos(stroke*PI)
      const hx=-12-70*reach*(reach>0?w.strength:1)
      // The forward hand skims the actual swell at full extension.
      const water=(waveY(x+hx*size)-y)/size+39+lift-depth-hx*sin(roll)
      const hy=30-49*sin(stroke*PI)*w.strength
      const handY=hy+(limit(water-5,-21,38)-hy)*ease((stroke-.72)/.28)
      const elbow=(hx-22)*.5-12*sin(stroke*PI)
      const elbowY=(34+handY)*.5-19*sin(stroke*PI)
      for(const [color,width] of [[ink,17],[skin,13]]){
        line(-22,34,elbow,elbowY,color,width)
        dot(elbow,elbowY,width/2,width/2,color)
        line(elbow,elbowY,hx,handY,color,width)
      }
      line(-22,34,-22+(elbow+22)*.72,34+(elbowY-34)*.72,red,21)
      dot(hx,handY,9,9,skin,ink)
      childHead({back:false})
    },1,roll)
  })
  c.restore()

  // A short wake travels with each object.
  function foam(cx,span){
    const s=swimScale(cx)
    for(let j=0;j<span;j++){
      const f=(j*.618+t*.55)%1
      const X=cx+span*s*(.4-f)
      dot(X,waveY(X)+sin(j*42+t*6)*5*s,(2+j%4)*s,(1+j%3)*s,'#fff1d4ca')
    }
  }
  foam(x,w.land?58:132)
  if(!w.land&&!w.sunk&&stroke>.94){
    const contact=x+58*size
    const radius=size*(10+5*sin(t*12))
    line(contact-radius,waveY(contact),contact+radius,waveY(contact),cream,3*size)
  }
  if(!w.land)for(let i=0;i<2;i++)foam(w.tools[i]?x-size*(72+i*46):driftX(i),47)
  const fumble=(w.age-w.flail)*4
  if(fumble<1)for(let j=0;j<14;j++){
    dot(x+size*(j*5-35),y-110*fumble*(1-fumble)*size*abs(cos(j)),2,3,cream)
  }
  for(let j=0;j<30*w.strength;j++){
    const f=(stroke+j*.003)
    if(f<1)dot(x+(45-j*3-f*55)*size,y-280*w.strength*f*(1-f)*abs(sin(j*5))*size,(2+j%3)*size,3*size,cream)
  }
  c.restore()
}
