'use strict'
// Two streets share the same workshops. The player can take a word
// upstairs, substitute its neighbour, or try it with another listener.
let inlet=null,inletVisit=null
const dyes={sovi:'#ce3623',nelu:'#215997'}, motifs={pevu:'shell',iske:'bird'}
const stops=[
  [85,'back'],[323,'sleep'],[552,'host'],[930,'sovi'],[1190,'nelu'],
  [1500,'dyer'],[1820,'pevu'],[2090,'iske'],[3170,'porter'],[3500,'board']
]
const stairs=[[690,900],[2400,2190]]
// The family's broken stern is always the same. The crew towing it varies.
function newPassage(){
  const pick=o=>Object.values(o)[Math.floor(Math.random()*Object.keys(o).length)]
  return {pilot:{color:pick(dyes),mark:pick(motifs)},sand:2,water:2,
    helper:{x:4910,y:790,phase:0,vx:0,face:1},across:false}
}
function followingTow(i){
  return i.boat?.tow===true
}
function openInlet(){
  const old=inletVisit
  if(!lane?.arrived)lane=null
  weather=null
  inlet=old||{p:{x:460,y:790,vx:0,vy:0,face:1,phase:0,bend:0},cam:0,
    host:{x:552,y:790,vx:0,phase:0,face:-1},passage:newPassage(),season:0,growth:0,upper:false,target:null,cloth:null,boat:null,heard:new Set(),rope:0}
  if(old)Object.assign(old.p,{x:130,face:1,vx:0})
  if(lane){lane.visit=false;lane.aim=null;lane.p.vx=0;inletVisit=inlet}
  inletAudio('host-pevu');inletAudio('dyer-pevu')
  for(const key of [...Object.keys(dyes),...Object.keys(motifs)]){
    for(const prefix of ['','echo-'])inletAudio(prefix+key)
  }
  for(const col in dyes)for(const n in motifs){
    inletAudio(col+'-'+n);inletAudio('call-'+col+'-'+n)
  }
  for(const a of Object.values(words))a.pause()
  keys.clear();fade=1;goal=call=null
}
function inletAudio(name){words[name]??=new Audio('art/voices/'+name+'.mp3')}
function speakAt(key,x,y){
  const a=words[key]
  for(const v of Object.values(words))v.pause()
  a.currentTime=0;a.play().catch(()=>{})
  inlet.voice={x,y,text:key==='S1'?'nayo ruma':key.replace(/^(echo|call|host|dyer)-/,'').replace('-',' '),end:t+1.45}
}
function inletPhrase(i){
  return [i.col,i.noun].filter(Boolean).join('-')
}
function seasonTurn(i){
  i.season=(i.season+1)%4
  i.growth=max(i.growth,i.season/3)
  i.heard.clear();fade=1
}
function inletAction(){
  const i=inlet,p=i.p
  if(i.air||i.climb||i.trip||i.sleep||i.reach>t||i.passage.work||i.passage.row)return
  i.target=null
  if(i.far){
    if(p.x<4780){
      if(p.x>4680){i.target={x:4670,act:true};return}
      i.trip={from:t,back:true}
    }else if(followingTow(i))passageAction(i)
    return
  }
  if(i.upper){
    if(abs(p.x-2580)<130&&!i.lift){
      if(abs(p.x-2542)>10){i.target={x:2542,act:true};return}
      i.reach=t+.86;p.vx=0;p.face=1
    }else if(abs(p.x-1540)<460&&i.cloth)seasonTurn(i)
    else if(i.noun||i.col)speakAt(i.col&&i.noun?inletPhrase(i):'echo-'+(i.noun||i.col))
    return
  }
  if(i.host.x>2700&&abs(p.x-i.host.x)<100&&p.x<3050){
    i.host.gift=true;p.bend=.47;speakAt('host-pevu',i.host.x,557);return
  }
  const [x,what]=stops.find(([x])=>abs(x-p.x)<=116)||[]
  const phrase=inletPhrase(i)
  if(what==='back'&&lane){
    for(const a of Object.values(words))a.pause()
    lane.p.face=-1;inlet=null;keys.clear();fade=1;return
  }
  if(what==='sleep'){
    if(abs(p.x-x)>10){i.target={x,act:true};return}
    i.sleep=t;p.vx=0;p.bend=0;p.face=1;return
  }
  if(what in dyes||what in motifs){
    i.choices=null
    if(what in dyes)i.col=what
    else i.noun=what
    p.bend=.47
    speakAt(i.col&&i.noun?inletPhrase(i):'echo-'+what)
    return
  }
  if(what==='board'&&i.boat){
    if(t-i.boat.from<=3.5)return
    if(p.x<3490){i.target={x:3500,act:true};return}
    i.trip={from:t,back:false};return
  }
  if(what==='host'&&i.host.x>720)return
  if(what==='host'&&!phrase){speakAt('host-pevu',552,563);return}
  if(phrase)speakAt(i.col&&i.noun?phrase:'echo-'+phrase)
  i.choices=null
  if(!i.col||!i.noun){
    // One word still names two boats. Let the listener show both.
    if(['porter','board','host','dyer'].includes(what)){
      const listener=what==='board'?3170:x
      const samples=[]
      for(const col in dyes)for(const noun in motifs){
        if((!i.col||i.col===col)&&(!i.noun||i.noun===noun))
          samples.push({color:dyes[col],mark:motifs[noun]})
      }
      i.choices={listener,samples,from:t}
    }
    return
  }
  const design={color:dyes[i.col],mark:motifs[i.noun],from:t}
  if(what==='dyer'||what==='host'){
    i.cloth=design;i.printed=t
  }else if(what==='porter'||what==='board'){
    if(p.x>3410)p.x=3410
    const pilot=i.passage.pilot
    design.tow=i.rope===1&&design.color===pilot.color&&design.mark===pilot.mark
    i.boat=design;i.answer={at:t+1.25,key:'call-'+phrase}
  }
}
function inletTouch(q){
  const i=inlet,x=q.x+i.cam
  if(i.air||i.climb||i.trip||i.sleep||i.reach>t||i.passage.work||i.passage.row)return
  if(i.far){
    if(i.passage.across)i.target={x:x<6600?6480:limit(x,6480,6950),act:x<6600}
    else if(x<4800)i.target={x:4670,act:true}
    else if(followingTow(i)&&x>5000)i.target={x:x<5290?5140:5440,act:true}
    else i.target={x:limit(x,4670,5240)}
    return
  }
  if(i.upper&&i.rope===1&&i.p.x>=2440&&x>2670){
    i.target={x:2620,jump:true};return
  }
  if(!i.upper&&i.host.x>2700&&abs(x-i.host.x)<62){
    i.target={x:i.host.x+56,act:true};return
  }
  if(i.boat&&x>3390){i.target={x:3500,act:true};return}
  if(abs(x-i.p.x)<43&&q.y>i.p.y-135&&q.y<i.p.y+5)return inletAction()
  const high=q.y<480&&x>700&&x<2770
  const stair=stairs.find(([b,a])=>abs(x-(b+(a-b)*(790-q.y)/370))<58&&q.y>390&&q.y<776)
  if(stair){i.target={x:stair[+i.upper],stair};return}
  if(high!==i.upper){
    const pair=stairs[Number(x>1550)]
    i.target={x:pair[+i.upper],stair:pair,after:{x:high?limit(x,900,2620):limit(x,55,3500),act:true}}
    return
  }
  const stop=!high&&stops.find(([u])=>abs(u-x)<106)
  const stand=stop&&['host','dyer','porter'].includes(stop[1])?stop[0]-82:stop?.[0]
  i.target={x:stop?stand:limit(x,high?900:55,high?2620:3500),act:!!stop||high}
}
function inletClimb(i,pair){
  const [x,end]=i.upper?[pair[1],pair[0]]:pair
  if(abs(i.p.x-x)>12){
    i.target={x,stair:pair,after:i.target?.after};return
  }
  i.climb={x,end,from:t,y:i.p.y,dy:i.upper?370:-370,after:i.target?.after}
  i.target=null;i.p.vx=0;i.p.face=Math.sign(end-x)
}
function inletUpdate(dt){
  const i=inlet,p=i.p
  if(trailBird.found&&!i.guide&&!i.lift&&abs(p.x-2090)<140)i.guide=t
  if(surf){surf.gain.value=.015+.025*limit((p.x-2400)/900);rumble.gain.value=0}
  // Once the child has spent time here, someone sees them off.
  const host=i.host
  const escort=i.growth>0&&p.x>2220
  const dest=escort?(p.x>2830?2960:limit(p.x-185,552,2960)):552
  host.vx=limit((dest-host.x)*3,-263,263)
  host.x+=dt*host.vx;host.phase+=dt*abs(host.vx)*.033
  host.face=abs(host.vx)>5?Math.sign(host.vx):p.x>host.x?1:-1
  if(i.answer&&t>=i.answer.at){speakAt(i.answer.key,3170,550);i.answer=null}
  i.rope=min(1,i.rope+(i.lift?dt*.55:0))
  p.bend=max(0,p.bend-dt)
  i.ask=i.reach>t
  if(i.ask){
    const u=1-(i.reach-t)/.86
    i.hop=31*sin(PI*u)
    if(u>.45&&i.growth>=.99)i.lift=true
    return
  }
  i.hop=0
  if(i.sleep){
    if(t-i.sleep>=2.15){seasonTurn(i);i.sleep=0}
    return
  }
  if(i.far&&updatePassage(i,dt))return
  const prev=p.phase
  if(i.air){
    const steer=Number(keys.has('arrowright')||keys.has('d'))-Number(keys.has('arrowleft')||keys.has('a'))
    p.vx=limit(p.vx+dt*140*steer,220,520)
    p.x+=p.vx*dt;p.vy+=1390*dt;p.y+=p.vy*dt
    if(p.y>=790){
      p.y=790;p.vy=0;i.air=false;p.bend=.36;stepSound(true)
    }
  }else if(i.trip){
    const {from,back}=i.trip,u=limit((t-from)/5)
    const v=back?1-u:u
    p.x=3500+1170*ease(v);p.y=790+4*sin(3*t)*sin(PI*v)
    p.vx=0;p.face=back?-1:1
    if(u===1){i.trip=null;i.far=!back}
  }else if(i.climb){
    const a=i.climb,u=limit((t-a.from)/1.45)
    p.x=a.x+(a.end-a.x)*u;p.y=a.y+a.dy*u;p.phase+=dt*14;p.vy=a.dy/1.45
    if(u===1){i.upper=!i.upper;i.climb=null;i.target=a.after||null;p.vy=0}
  }else{
    const up=keys.has('arrowup')||keys.has('w'),down=keys.has('arrowdown')||keys.has('s')
    if(!i.far&&!i.target&&(i.upper?down:up)){
      const pair=stairs.find(a=>abs(p.x-a[+i.upper])<118)
      if(pair)return inletClimb(i,pair)
      if(!i.upper&&i.p.x<415&&i.p.x>225&&up&&!i.rested){i.rested=true;return inletAction()}
    }
    if(!up)i.rested=false
    let dir=Number(keys.has('arrowright')||keys.has('d'))-Number(keys.has('arrowleft')||keys.has('a'))
    const edge=i.far?passageEdge(i):i.upper?2620:i.boat&&t-i.boat.from>3.5?3500:3410
    if(i.target){
      if(i.boat&&i.target.x>edge&&edge===3410&&p.x>=3400){p.vx=0;return}
      const dest=min(edge,i.target.x),dx=dest-p.x
      if(abs(dx)<10){
        const target=i.target;p.vx=0;p.x=dest
        if(target.jump)dir=1
        if(target.stair)return inletClimb(i,target.stair)
        i.target=null
        if(target.act)return inletAction()
      }else dir=Math.sign(dx)
    }
    if(dir)p.face=dir
    const speed=i.far?302+78*i.growth:465+95*i.growth
    const response=i.far?(dir?9:15):(dir?11:22)
    p.vx+=(dir*speed-p.vx)*min(1,dt*response)
    // A single frame at full stride can carry the child past a tapped stop.
    const step=i.target?dir*min(abs(i.target.x-p.x),dir*p.vx*dt):p.vx*dt
    p.x=limit(p.x+step,i.far?(i.passage.across?6480:4670):i.upper?900:55,edge)
    if(i.upper&&i.rope===1&&p.x>=2610&&dir>0){
      i.air=true;i.upper=false;i.target=null
      p.vx=400;p.vy=-420;p.face=1
    }
    p.phase+=abs(step)*(i.far?.042:.033)
    if(i.upper&&i.cloth&&!i.cloth.crossed&&abs(p.x-1540)<45){
      i.cloth.crossed=true;seasonTurn(i)
    }
    if(!i.far&&!i.upper&&!i.air){
      for(const [x,k] of stops){
        if(k==='host'&&i.host.x>720)continue
        if(abs(x-p.x)>90||i.heard.has(k)||!(k in dyes||k in motifs||k==='host'))continue
        if(i.voice?.end>t+.6)continue
        const voice=k==='host'?'host-pevu':k==='pevu'?'dyer-pevu':k
        speakAt(voice,x,553);i.heard.add(k)
      }
    }
  }
  if(Math.floor(prev/PI)!==Math.floor(p.phase/PI))stepSound(false)
  i.cam=limit(p.x-640,0,5500)
}

// A sand bar cuts off a flooded skiff. Missing gear changes the job,
// never the destination. The old lift call brings a second pair of hands.
function passageEdge(i){
  if(!followingTow(i))return 5240
  if(i.passage.across)return 6950
  return i.passage.sand?5140:5440
}
function passageAction(i){
  const a=i.passage,p=i.p
  const x=passageEdge(i)
  if(a.across){
    if(p.x>6600)return
    if(p.x>6490){i.target={x:6480,act:true};return}
  }else{
    if(p.x<x-155)return
    if(p.x<x-10){i.target={x,act:true};return}
    if(a.sand||a.water){
      const digging=a.sand>0,help=!recovered[digging?1:0]
      a.work={key:digging?'sand':'water',help,u:0}
      p.vx=0;p.face=digging?1:-1
      if(help)speakAt('S1')
      return
    }
  }
  a.row={from:t,back:a.across};p.vx=0
}
function strokePhase(row){return 2*PI*(t-row.from)/1.2}
function updatePassage(i,dt){
  if(!followingTow(i))return false
  const a=i.passage,p=i.p,h=a.helper,w=a.work
  const goal=w?.help?p.x-78:4910
  h.vx=limit((goal-h.x)*7,-246,246)
  h.x+=h.vx*dt;h.phase+=abs(h.vx)*dt*.033;h.face=h.vx<-1?-1:1
  if(w){
    if(w.help&&abs(h.x-goal)>4)return true
    w.u=min(1,w.u+dt/(w.help?1.65:.87))
    p.bend=.47*w.u
    p.water=w.key==='water'&&!w.help&&w.u>.38&&w.u<.75
    if(w.u===1){
      a[w.key]=w.help?0:a[w.key]-1
      p.bend=0;a.work=null;stepSound(true)
    }
    return true
  }
  if(a.row){
    const u=limit((t-a.row.from)/6)
    // Five strokes per crossing. Speed peaks during the pull and the
    // skiff coasts through recovery, with the same landing time and place.
    const glide=u+.29*(1-cos(strokePhase(a.row)))/(10*PI)
    p.x=5440+1040*ease(a.row.back?1-glide:glide)
    p.y=790+4*sin(3*t)*sin(PI*u);p.face=a.row.back?-1:1
    i.cam=limit(p.x-640,0,5500)
    if(u===1){a.across=!a.row.back;a.row=null;p.y=790}
    return true
  }
  return false
}
