'use strict'
// Both lanes use world coordinates. Height is independent of the camera.
// Shared print blocks. Each rectangle excludes the adjacent motif's gutter.
function printBlock(file){
  const image=new Image()
  image.src='art/'+file+'.png'
  return image
}
const buildings=printBlock('architecture'),harbour=printBlock('harbour'),islets=printBlock('passage')
const masonry=printBlock('seawall')
const dusk=new Image()
dusk.src='art/reach.png'
let lane,pier,fade=0
const slip=3480, netLeft=1650,netRight=2090
const homeGrade=[[0,466],[420,466],[915,595],[1100,595],[1510,740],[2700,740],[3200,791],[5000,791]]
const portGrade=[[0,638],[365,638],[865,754],[1180,754],[1510,740],[2700,740],[3200,791],[5000,791]]
function road(x,port=lane?.port){
  const grade=port?portGrade:homeGrade
  for(let i=1;i<grade.length;i++){
    const [a,y]=grade[i-1],[b,z]=grade[i]
    if(x<=b)return y+(z-y)*limit((x-a)/(b-a))
  }
  return 791
}
function rooftop(x){return 492+(x-2110)*.17}
function openLane(port=false){
  inlet=null
  const person=x=>({x,y:road(x,port),vx:0,vy:0,face:1,phase:0,bend:0})
  lane={port,p:person(262),dad:person(505),cam:0,ride:false,ask:false,started:false,
    air:false,roof:false,lean:0,aim:null,basket:false,winch:0,steps:[],kick:0,pulse:-10,
    heard:false,raised:0,haul:0,voice:null,won:null,ferry:0,aboard:false,arrived:false}
  keys.clear();goal=call=null
  for(const a of Object.values(words))a.pause()
  if(port)fade=1
}
function returnToPier(){
  lane=pier;lane.returnedAt=t
  lane.aim=null;lane.ask=lane.ride=lane.air=lane.roof=false
  lane.push=lane.kick=lane.lean=0
  Object.assign(lane.p,{x:3610,y:road(3610,false),face:-1,vx:0,vy:0})
  lane.cam=2280;lane.steps=[]
  goal=call=null;fade=1
  for(const a of Object.values(words))a.pause()
}
function leaveLane(){
  if(!lane.port){
    pier=lane
    // The beach conversation waits while the child is back in the village.
    if(lane.returnedAt!==undefined){
      const away=t-lane.returnedAt
      replyAt+=away;stormAt+=away
      delete lane.returnedAt
    }
    Object.assign(child,{x:387,y:695,face:1,vx:0,vy:0,wet:false,back:false})
    nextCall=t+5
  }else child.x=1400
  lane=null;fade=1;keys.clear();goal=null
  for(const a of Object.values(words))a.pause()
}
function netCall(l,echo){
  for(const voice of Object.values(words))voice.pause()
  const a=words[echo?'S1':l.port?'K1':'R1']
  a.currentTime=0;a.volume=.65;a.play().catch(()=>{})
  l.voice={echo,end:t+1.15}
  l.haul=.86
}
function boatPosition(l){
  // The boat shuttles until the child steps aboard.
  return 3320+1040*(l.aboard?ease(l.ferry):.5-.5*cos(l.ferry))
}
function laneAction(){
  const l=lane,p=l.p
  if(l.basket){
    if(!l.winch){netCall(l,true);l.haul=0;l.winch=.001}
    return
  }
  if(l.arrived&&p.x>=4560&&!l.air)return openInlet()
  if(l.arrived&&p.x<4560&&!l.air){
    l.arrived=false;l.reverse=true;l.ferry=1;l.aim=null;p.vx=0
    return
  }
  if(l.aboard&&!l.arrived)return
  if(l.ride){
    l.ride=false;l.air=true
    p.vx=l.dad.vx+p.face*245;p.vy=-365;l.kick=.48
    l.dad.vx*=.62
  }else if(!l.air&&p.x>netLeft-100&&p.x<netRight+80&&l.heard){
    if(!l.haul&&t-l.pulse>.5)netCall(l,true)
  }else if(!l.port&&!l.air){
    l.ask=!l.ask;l.started=true;l.aim=null
  }else if(l.port&&p.x>2960&&!l.air&&!l.aboard){
    // The same call gets an answer from the boatman.
    if(!l.voice||l.voice.end<t){
      netCall(l,true);l.haul=0;l.waitBoat=3.7
    }
  }
}
function laneTouch(q){
  const l=lane,p=l.p,x=q.x+l.cam
  if(l.arrived&&x>4610&&q.y<810){l.aim=4690;l.visit=true;return}
  l.visit=false
  if(abs(x-p.x)<85&&q.y>p.y-150&&q.y<p.y+30||
      !l.port&&abs(x-l.dad.x)<65&&q.y>l.dad.y-225&&q.y<l.dad.y)
    return laneAction()
  if(q.y>750&&x>p.x)l.tapPush=t+.75
  l.aim=x
}
function stepSound(hard){
  if(!audio||audio.state!=='running')return
  const src=audio.createBufferSource(),g=audio.createGain()
  const buffer=audio.createBuffer(1,Math.floor(audio.sampleRate*.06),audio.sampleRate)
  const data=buffer.getChannelData(0)
  let a=0
  for(let i=0;i<data.length;i++){
    a=.63*a+(Math.random()-.5)
    data[i]=a*Math.exp(-i/(audio.sampleRate*.009))
  }
  src.buffer=buffer;g.gain.value=hard?.17:.065
  src.connect(g).connect(audio.destination);src.start()
}
function updateDad(l,dir,dt){
  const f=l.dad,p=l.p
  let v=0
  if(l.ride){
    v=dir*570
    if(dir)f.face=dir
  }else if(l.ask||p.x<f.x-470||!dir&&abs(p.x-f.x)>290){
    f.face=Math.sign(p.x-f.x)||f.face
    if(abs(p.x-f.x)>52)v=f.face*475
    else if(l.ask&&!l.air){
      l.ride=true;l.ask=false;f.face=dir||1;l.raised=.24
    }
  }else if(l.started&&dir>0&&f.x<slip&&p.x>f.x-360){
    f.face=1;v=f.x>800&&f.x<1140?295:436
  }else f.face=Math.sign(p.x-f.x)||f.face
  f.vx+=(v-f.vx)*min(1,dt*7)
  f.x=limit(f.x+f.vx*dt,95,l.ride||l.ask?3715:max(slip,f.x))
  f.phase+=abs(f.vx)*dt*.028
  f.y=road(f.x)
  if(!l.won&&f.x>=slip&&!l.ride&&p.x<slip)l.won='dad'
  if(p.x<420&&f.x<670)l.won=null
  l.raised=max(0,l.raised-dt)
  if(l.ride){
    p.x=f.x-24*f.face;p.y=f.y-141+128*ease(l.raised/.24)-abs(sin(f.phase))*6
    p.face=f.face;p.phase=0;p.vx=f.vx;p.vy=0;l.roof=false;l.lean=0
  }
}
function laneUpdate(dt){
  const l=lane,p=l.p
  if(l.visit&&l.aim===null)l.visit=false
  if(l.visit&&l.arrived&&!l.air&&p.x>4610)return openInlet()
  if(surf){surf.gain.value=.015+.02*limit(p.x/slip);rumble.gain.value=0}
  let dir=Number(keys.has('arrowright')||keys.has('d'))-Number(keys.has('arrowleft')||keys.has('a'))
  if(l.aim!==null){
    const dx=l.aim-p.x
    if(abs(dx)<24||dx*p.vx>0&&abs(dx)<abs(p.vx)*.085)l.aim=null
    else dir=Math.sign(dx)
  }
  if(dir)l.started=true
  if(!l.port)updateDad(l,dir,dt)
  // A deliberate downhill plant at the lip carries the child past the rack.
  const down=keys.has('s')||keys.has('arrowdown')||l.tapPush>t
  if(!l.ride&&!l.air&&!l.aboard&&!l.basket&&dir>0&&down&&!l.pushed&&road(p.x+30)>road(p.x)){
    p.vx=695;l.push=.53;l.pushed=true;stepSound(true)
  }
  if(!down)l.pushed=false
  l.push=max(0,(l.push||0)-dt)
  const onNet=p.x>=netLeft&&p.x<=netRight&&!l.air&&!l.ride
  if(!l.haul&&t-l.pulse>3.6&&abs(p.x-1870)<(l.port?800:480))netCall(l,false)
  if(l.haul){
    l.haul=max(0,l.haul-dt)
    if(!l.haul){
      l.pulse=t;l.heard=true
      if(onNet){
        l.air=true;p.vy=-1010;p.vx=(dir||(l.voice?.echo?p.face:0))*493;l.kick=.4;stepSound(true)
      }
    }
  }
  if(l.port){
    if(l.basket&&!l.winch&&(!l.voice||t>l.voice.end+2.4)){
      netCall(l,false);l.haul=0;l.voice.basket=true
    }
    if(!l.aboard){
      if(l.winch>0)l.ferry+=(PI-l.ferry)*dt*2
      else if(l.waitBoat>0){
        l.waitBoat-=dt
        l.ferry=max(0,l.ferry-dt*3.6)
      }else l.ferry=(l.ferry+dt*.74)%(2*PI)
      if(p.x>3210&&!l.air&&boatPosition(l)<3380&&t>(l.disembark||0)){
        l.aboard=true;l.ferry=0;l.aim=null;p.vx=0
      }
    }
    if(l.aboard&&!l.arrived){
      l.ferry=limit(l.ferry+(l.reverse?-1:1)*dt/4.8)
      p.x=boatPosition(l);p.y=768+6*sin(t*3)
      l.arrived=l.ferry===1
      if(l.reverse&&l.ferry===0){
        l.aboard=l.reverse=false;l.winch=0;l.disembark=t+2;p.x=3180;p.face=-1
      }
    }
  }
  if(l.basket){
    if(l.winch)l.winch+=dt
    p.x=3000+1500*ease((l.winch-.6)/3.5)
    p.y=cableHeight(p.x)+243-91*ease(l.winch/1.25)
    if(l.winch>4.1){
      l.basket=false;l.air=true;l.aboard=l.arrived=true;l.ferry=1
      p.vy=-120;p.vx=246;l.kick=.7
    }
  }
  if(!l.basket&&!l.ride&&(!l.aboard||l.arrived)){
    const prev=p.x,oldY=p.y,prevPhase=p.phase
    l.kick=max(0,l.kick-dt)
    if(dir)p.face=dir
    const slope=(road(p.x+25)-road(p.x-25))/50
    const target=dir*(l.roof?580:360)+slope*360*abs(dir)
    // Reversing brakes immediately. A late step off a lip preserves momentum.
    if((!l.air||!l.kick)&&!l.push||dir*p.vx<0)
      p.vx+=(target-p.vx)*min(1,dt*(l.air?2.4:dir?5:10))
    p.x=limit(p.x+dt*p.vx,l.arrived?4330:64,l.port?(l.arrived?4870:3270):3790)
    l.lean+=(limit(p.vx*p.face/600,-1,1)-l.lean)*dt*7
    if(l.roof&&(p.x<2110||p.x>2730)){
      l.air=true;l.roof=false;p.vy=-140;l.kick=.3
    }
    if(l.air){
      p.vy+=1510*dt;p.y+=p.vy*dt
      if(p.x>=2110&&p.x<=2730&&oldY<=rooftop(prev)&&p.y>=rooftop(p.x))l.roof=true
      if(l.port&&!l.aboard&&abs(p.x-3000)<94&&oldY<=630&&p.y>=630){
        l.air=false;l.basket=true;l.winch=0;l.aim=null;l.lean=0
        Object.assign(p,{x:3000,y:630,vx:0,vy:0})
        stepSound(true)
      }else if(p.y>=(l.roof?rooftop(p.x):road(p.x))){
        l.air=false;p.vy=0;stepSound(true)
      }
    }
    if(!l.air&&!l.basket){
      p.y=l.roof?rooftop(p.x):road(p.x)
      p.phase+=abs(p.x-prev)*.061
      if(Math.floor(p.phase/PI)!==Math.floor(prevPhase/PI)){
        stepSound(false)
        l.steps.push({x:p.x,y:p.y,time:t,side:Math.sign(cos(p.phase))})
      }
    }
  }
  l.steps=l.steps.filter(o=>t-o.time<3.2)
  l.cam+=(limit(p.x-615+limit(p.vx*.32,-140,150),0,l.port?3400:2280)-l.cam)*min(1,dt*5)
  if(!l.port&&p.x>=slip&&!l.won&&!l.ride)l.won='child'
  if(!l.port&&l.ride&&l.dad.x>=3650&&dir>0)laneAction()
  if(!l.port&&p.x>3760||l.port&&p.x<70&&dir<0)leaveLane()
}

// Foreground key blocks. Keep the feet on a single picture plane.
function villager(f,coat,carry=false,reach=0,hat=false){
  const gait=sin(f.phase)*limit(abs(f.vx)/240),step=abs(gait)*6
  at(f.x,f.y,1,()=>{
    dot(0,1,56,7,'#40262852')
    for(const side of [-1,1]){
      const x=side*(12+gait*33),y=-8-max(0,side*cos(f.phase))*abs(gait)*22
      const kneeX=(side*10+x)*.5+13*abs(gait)
      for(const [color,w] of [[ink,22],['#375169',16]]){
        line(side*10,-76,kneeX,-43,color,w)
        dot(kneeX,-43,w/2,w/2,color)
        line(kneeX,-43,x,y,color,w)
      }
      dot(x+5,y,15,6,skin,ink);line(x-10,y+5,x+20,y+5,ink,5)
    }
    at(0,-step,1,()=>{
      path('M-12 -151 Q-36 -145 -29 -117 L-36 -59 Q-2 -49 36 -61 L24 -108 Q42 -151 9 -151Z',coat)
      path('M-15 -147 L14 -100 L21 -110 L-6 -151Z M17 -147 L-11 -99 L-20 -105 L9 -152Z',cream)
      path('M-32 -108 L28 -106 L30 -91 L-33 -94Z','#ae532d')
      for(let j=0;j<3;j++)line(-32,-69+j*4,31,-71+j*4,'#c3ced0',1.6)
      path('M-25 -92 L-32 -73 L-12 -72 L-6 -89 M24 -94 L4 -77 L28 -78Z','#101e303d',null)
      for(let j=0;j<4;j++)line(3+j*4,-89,9+j*5,-76,'#ffedbd55',1)
      dot(2,-165,23,27,skin,ink)
      path('M-20 -148 Q-38 -200 6 -195 Q25 -194 27 -177 L10 -178 L6 -171 L-9 -176 L-12 -150Z',ink)
      if(hat){
        path('M-48 -173 Q-26 -189 -5 -209 Q18 -191 52 -177 Q21 -167 -48 -173Z','#d79c4d')
        for(let j=-4;j<=4;j++)line(-4,-204,j*9,-174,'#86592f',1.5)
      }else path('M-23 -177 Q-5 -184 24 -181 L25 -174 L-24 -170Z M-20 -176 L-44 -166 L-36 -159Z',cream)
      path('M-12 -173 Q-6 -149 8 -140 Q-6 -139 -15 -147Z','#9e473648',null)
      line(9,-169,18,-171,ink,1.3)
      dot(15,-163,2.4,2.5,ink)
      path('M10 -152 q5 4 10 -1',null,ink,1.8)
      dot(-13,-161,5,6,skin)
      for(const side of [1,-1]){
        const x=carry?side*13-4:reach?55+10*side:side*16-39*side*gait
        const y=carry?-128:reach?-70-reach*72:-74+abs(gait)*13
        const a=side*20,b=-134
        line(a,b,x,y,ink,18);line(a,b,x,y,skin,13)
        at(a,b,1,()=>{
          path('M-12 -1 Q-4 -15 11 -4 L17 36 L-14 40Z',coat)
          line(-12,32,14,29,cream,3)
          if(coat==='#294863')swallow(0,14,.46)
          else at(0,14,.34,()=>crestMark('shell',cream))
        },1,Math.atan2(a-x,y-b))
        at(x,y,1,()=>{
          path('M-7 -6 Q-9 -10 -3 -10 L5 -8 Q11 -6 9 2 Q8 10 -2 8 Q-9 7 -7 -6Z',skin,ink,1.6)
          path('M-5 -5 Q0 -7 4 -2 L1 0 M6 3 L2 2 M4 6 L0 5',null,'#8e4e38',1.2)
        },1,.25*side)
      }
    })
  },f.face)
}
function hull(x,y,s,marked=false){
  // The reflected lines break and slide independently of the sail.
  if(lit)at(x,y,s,()=>{
    for(let i=1;i<48;i++){
      const dx=sin(i*4.17+t*3+x*.006)*(4+i*.33)*(1+sky.wind)
      const width=i<7?116-i*5:40*(1-i/54)
      const start=i<7?dx:dx+20
      line(start-width,i*3,start+width,i*3,i<7?'#182b426b':marked&&i>22&&i<29?'#e060364d':'#fff0cb45',2)
    }
  })

  at(x,y,s,()=>{
    // Let the upper sail breathe while the keel stays on the waterline.
    const lean=.012*sin(2*t+x*.001)+.012*sky.wind
    c.transform(1,0,-lean,1,0,0)
    c.drawImage(harbour,770,54,722,618,-146,-226,292,228)
    if(marked)at(32,-119,1.49,()=>crestMark(marked.mark||'bird',marked.color||red))
    path('M-132 -1 q51 4 91 2 M23 1 q49 2 103 -4',null,cream,2)
  },1,(.012+.023*sky.wind)*sin(t*2+x*.01))
}
function cottage(x,y,s,color,mark='waves'){
  at(x,y,s,()=>{
    c.drawImage(buildings,210,14,1116,564,-241,-317,482,321)
    for(let j=-2;j<=2;j++){
      const u=j*69
      line(u,-188,u,-176,'#693c2a',5)
      const z=sin(t*2+j*.25+x*.007)*5-sky.wind*15
      path('M'+(u-33)+' -187 h66 l'+z+' 85 q-33 4 -66 0Z',color)
      for(let m=-2;m<=2;m++)line(u+m*11,-185,u+m*11+z,-105,m%2?'#ffe4ac2b':'#15192533',2)
      path('M'+(u-32)+' -187 h64 l'+z*.12+' 10 h-64Z','#15192544',null)
      if(j%2===0)at(u+z*.5,-140,.73,()=>crestMark(mark,cream))
    }
  })
}
function rack(x,y){
  for(const j of [0,345]){
    line(x+j,y,x+j,y-236,ink,12)
    line(x+j-2,y,x+j-2,y-236,'#be7943',5)
  }
  line(x-28,y-210,x+371,y-210,ink,8)
  for(let i=0;i<16;i++){
    at(x+i*21+13,y-208,.88,()=>{
      line(0,0,0,15,ink,1.5)
      path('M0 15 L-7 9 L-2 22 Q-15 45 0 66 Q13 44 2 21 L8 9Z',i%2?'#a5bbc0':'#e0ac64')
      line(0,25,2,51,cream,2)
      dot(2,54,2,2,ink)
    },1,.08*sin(t*3+i*.4)+sky.wind*.29)
  }
}
function netScene(l){
  const y=740,age=t-l.pulse
  const pull=age<.9?1-ease(age/.9):0
  const dip=88-85*pull+sin(t*3)*3
  const edge=648-pull*56
  function mesh(u,v){return [netLeft+440*u,edge+4*u*(1-u)*dip+v*53]}
  for(let j=0;j<=6;j++){
    const a=j/6
    path('M1650 '+(edge+a*53)+' q220 '+dip*2+' 440 0',null,j===0?ink:'#624638',j===0?5:1.7)
  }
  for(let j=0;j<=28;j++){
    for(const d of [-1,1]){
      const u=j/28,v=u+d*.045
      if(v>=0&&v<=1)line(...mesh(u,0),...mesh(v,1),'#573e32',1.5)
    }
    if(j%4===0)dot(...mesh(j/28,0),8,6,'#dd7935',ink)
  }
  for(const side of [1,-1]){
    const x=side===1?1590:2150
    villager({x,y,vx:0,phase:0,face:side},'#466e74',false,(670-edge)/72,true)
  }
}
function laneCaption(l){
  if(l.voice&&l.voice.end>t){
    const x=l.voice.echo?l.p.x:l.voice.basket?3160:1590,y=l.voice.echo?l.p.y-144:l.voice.basket?539:502
    if(captions){
      dot(x,y,99,27,cream,ink);c.fillStyle=ink;c.font='italic 31px Georgia';c.textAlign='center'
      c.fillText('nayo ruma',x,y+10)
    }else for(let i=-1;i<=1;i++)line(x+30,y+12*i,x+46,y+21*i,cream,4)
  }
}
function quay(a,b){
  const count=Math.ceil((b-a)/1230),width=(b-a)/count
  for(let j=0;j<count;j++){
    const span=Math.min(1508,width*1.29)
    c.drawImage(buildings,14,639,span,142,a+j*width,789,width+1,126)
  }
}
// Keep the size of each stone constant across changes of grade.
function seaWall(grade){
  for(let j=1;j<grade.length-1;j++){
    const [x,y]=grade[j-1],[end,z]=grade[j],width=end-x
    at(x,y,1,()=>{
      c.transform(1,(z-y)/width,0,1,0,0)
      c.beginPath();c.rect(-.7,-1,width+1.4,480);c.clip()
      c.drawImage(masonry,-x,-1,1601,468)
      if(end>=1600)at(3200-x,-1,1,()=>c.drawImage(masonry,0,0,1601,468),-1)
      const shade=c.createLinearGradient(0,18,0,380)
      shade.addColorStop(0,'#1323360d');shade.addColorStop(1,'#13233670')
      c.fillStyle=shade;c.fillRect(0,18,width,460)
    })
  }
}
function cableHeight(x){
  const u=(x-3000)/1500
  return 387+280*u*(1-u)
}
function timber(x,y,X,Y,width){
  const length=hypot(X-x,Y-y)
  at(x,y,1,()=>{
    line(0,0,0,length,ink,width)
    c.drawImage(buildings,314,231,25,332,2-width/2,0,width-4,length)
    for(const h of [9,length-17]){
      for(let j=0;j<3;j++)line(-width/2,h+3*j,width/2,h+3*j-1,j===1?'#dcc08b':'#392d2a',2)
    }
  },1,Math.atan2(x-X,Y-y))
}
function wicker(width,base,height){
  path('M-'+width+' 0 H'+width+' L'+base+' '+height+' H-'+base+'Z','#976036')
  for(let y=2;y<height;y+=4){
    const d=width-2-(width-base)*y/height
    line(-d,y,d,y,y%8===2?'#ebc789':'#ce924f',1.8)
  }
  for(let j=-6;j<=6;j++){
    const x=j*width/6.5,X=j*base/6.5
    line(x,0,X,height,'#512e24',2)
    line(x+2,1,X+2,height,'#f6cc86',1)
  }
  line(-width,0,width,0,ink,5);line(-width,0,width,0,'#eac17b',2)
}
function cargo(x,y){
  at(x,y,1,()=>{
    timber(0,0,0,-404,18)
    timber(-32,-354,198,-415,13)
    timber(0,-238,127,-394,10)
    line(0,-404,180,-410,ink,3)
    const h=-254+74*sin(t*1.6)
    line(170,-406,170,h,ink,3)
    dot(170,-406,11,11,'#c0844c',ink)
    line(170,h-42,112,h,ink,3);line(170,h-42,225,h,ink,3)
    at(170,h,1,()=>{
      wicker(62,46,57)
    })
    for(let i=0;i<4;i++){
      const X=i*62-150
      path('M'+X+' -61 h59 v60 h-59Z','#98542e')
      for(let j=0;j<4;j++)line(X+3,-4-j*15,X+56,-4-j*15,'#e2a45f',4)
      line(X+12,-60,X+12,0,ink,4);line(X+45,-60,X+45,0,ink,4)
    }
  })
}
function laneArt(l){
  const grade=l.port?portGrade:homeGrade
  const bg=l.port?dusk:plate
  if(!lit&&bg.naturalWidth){
    const pan=l.cam/(l.port?3400:2280)
    if(l.port)c.drawImage(bg,-350*pan,-64,1950,1000)
    else c.drawImage(bg,-490-500*pan,-164,2590,1760)
  }
  if(!lit)for(let j=0;j<125;j++){
    const x=(j*199.8+t*13-l.cam*.25+1600)%1600
    line(x,(l.port?535:665)+j*2.9,x+24+19*sin(t+j),(l.port?535:665)+j*2.9,'#fff2ce75',1.6)
  }
  for(let j=0;j<5;j++)hull(500+j*480-l.cam*.29,(l.port?508:672)+j%3*25,.22+j%3*.08)
  for(let i=0;i<5;i++){
    const x=(2300+i*79+t*46-l.cam*.21)%2100-150
    // The racing flock follows the opening below the projecting pine.
    const canopy=l.port?0:1-ease((x+500*l.cam/2280-440)/270)
    const y=172+155*canopy+i%3*24+30*sin(t*.9+i)
    at(x,y,.7,()=>path('M-22 '+(sin(6*t+i)*9)+' Q-6 -5 0 5 Q7 -6 21 '+(sin(6*t+i)*9),null,ink,3))
  }
  c.save();c.translate(-l.cam,0)
  if(l.port){
    hull(boatPosition(l),785+6*sin(t*3),1.23,{mark:'shell',color:dyes.nelu})
    cottage(4770,785,1.2,'#36586b','shell')
    quay(4310,5050)
  }else hull(3500,769+5*sin(t*3),1.4,true)
  if(l.port){
    for(let i=0;i<5;i++)cottage(85+i*287,road(85+i*287)+50,.94+i%3*.18,i%2?'#98462b':'#244358')
    cargo(884,754)
  }else{
    cottage(82,464,1.27,'#bb4427','bird')
    cottage(1250,721,.91,'#416779')
    rack(803,595)
  }
  cottage(2450,743,1.15,l.port?'#a64329':'#345975')
  // An awning is a one-way landing. The market underneath stays traversable.
  path('M2110 492 L2730 597 L2730 620 L2110 515Z','#344e6a')
  for(let i=0;i<20;i++){
    const x=2110+31*i,y=rooftop(x)
    path('M'+x+' '+y+' l31 5 v23 q-15 6 -31 -5Z',i%2?'#34566b':'#f3d19a')
  }
  if(l.port){
    for(const x of [3000,4500]){
      timber(x,790,x,347,17)
      timber(x-48,361,x+48,361,10)
      dot(x,387,17,17,'#bb7132',ink)
      for(let j=0;j<3;j++)line(x-10,402+j*4,x+10,402+j*4,cream,2)
    }
    path('M3000 387 Q3750 527 4500 387',null,ink,4)
    path('M3000 387 Q3750 527 4500 387',null,'#f4c890',1.4)
    const x=l.basket?l.p.x:l.winch?4500:3000
    const top=cableHeight(x),bottom=l.basket?l.p.y:top+(l.winch?152:243)
    dot(x,top,10,10,'#b47437',ink)
    for(const d of [-1,1])line(x,top,x+d*88,bottom,ink,3)
    at(x,bottom,1,()=>{
      wicker(91,75,40)
    })
    if(l.cam<3300){
      const f={x:3160,y:785,face:-1,phase:0,vx:0}
      villager(f,'#2d6970',false,l.basket?.8+.25*sin(t*6):.25,true)
    }
  }
  for(const x of [2130,2710])line(x,rooftop(x)+28,x,740,ink,7)
  seaWall(grade)
  quay(3200,l.port?3290:3990)
  netScene(l)
  for(const s of l.steps){
    c.globalAlpha=.58*(1-(t-s.time)/3.2)
    dot(s.x,s.y+8,7,3,ink)
  }
  c.globalAlpha=1
  // Small tufts in the joint just under the coping stones.
  for(let j=0;j<14;j++){
    const x=(j*773)%3150,y=road(x)+31
    if(x<l.cam-30||x>l.cam+1630||y>920)continue
    const wind=sin(x*.007-t*2)*4-sky.wind*9
    at(x,y,.55+.19*(j%4),()=>{
      for(let k=-3;k<=3;k++){
        const h=-12-13*cos(k*.5+j)
        path('M0 0 Q'+(k*3+wind)+' -19 '+(k*8+wind)+' '+h+' L3 1Z',k%2?'#365857':'#849359','#2b4c4a',1)
      }
    })
  }
  // Light crosses the architecture and nets before the figures are printed.
  c.save()
  c.setTransform(1,0,0,1,0,0)
  if(lit)tintActors(sky)
  c.restore()
  if(!l.port){
    const f=l.dad
    villager(f,'#294863',l.ride,l.ask||!l.started||l.won&&f.x>=slip?.86+.24*sin(t*6):0)
  }
  if(!l.ride&&!l.basket){
    const feet=l.aboard&&!l.arrived?l.p.y:l.roof?rooftop(l.p.x):road(l.p.x)
    const sun=(l.port?-1:1)*(1-shadeAt(l.p.x-l.cam,feet)*.7)
    const contact=1-limit((feet-l.p.y)/340)
    c.save()
    c.globalAlpha=.25*abs(sun)*contact
    at(l.p.x,feet,1,()=>{
      c.transform(1,0,.34*sun,.12,0,0)
      dot(0,89,34,35,ink)
      path('M-19 0 L-26 68 Q0 88 28 68 L19 0Z',ink,null)
    })
    c.restore()
    dot(l.p.x,feet,31,5,'#49372b55')
  }
  kid(.72,l.p,l)
  if(l.ride){
    const p=l.p
    at(p.x,p.y,.72,()=>{
      // The near arm reaches the knot of the headband.
      line(27,-60,37,-49,ink,15);line(27,-60,37,-49,skin,11)
      dot(37,-49,7,7,skin,ink)
    },p.face)
  }
  laneCaption(l)
  if(l.port&&l.arrived){
    const near=l.p.x>4640
    villager({x:4740,y:790,vx:0,phase:0,face:-1},'#853f30',false,near?.86+.14*sin(5*t):.2)
    if(near)at(4677,656+10*sin(t*5),1.1,()=>shell(0))
  }
  if(!l.port&&l.won==='child')for(let j=0;j<4;j++)swallow(3470+j*42,423-abs(sin(t+j))*88,.7)
  c.restore()
}
