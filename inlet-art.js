'use strict'
// Landscape pieces shared by the canal and the hillside.
function gate(x,y,s){
  at(x,y,s,()=>{
    c.drawImage(harbour,58,84,674,590,-182,-280,364,282)
  })
}
// Print the bark and sprays separately so only the tips catch the wind.
let cherryPrint
function cutCherry(season){
  const layers=[],screen=c
  let seed=247
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  const tips=[]
  function layer(){
    const sheet=document.createElement('canvas')
    sheet.width=1080;sheet.height=810
    layers.push(sheet)
    c=sheet.getContext('2d')
    c.scale(1.5,1.5);c.translate(330,508)
    c.lineJoin=c.lineCap='round'
  }
  // Each groove follows the same bends as the outer edges of its limb.
  function limb(width,points){
    const rows=[]
    for(let i=0;i<points.length-2;i+=2){
      const x=points[i],y=points[i+1],dx=points[i+2]-x,dy=points[i+3]-y
      const len=hypot(dx,dy),n=Math.ceil(len/5)
      for(let j=0;j<n;j++){
        const u=j/n,r=width*(1-(i+2*u)/(points.length-2))+.65
        rows.push([x+dx*u,y+dy*u,-dy/len,dx/len,r*(.91+.19*rand()),rand()*2-1])
      }
    }
    function cut(a,b,offset,col,w){
      c.beginPath()
      for(let k=a;k<b;k++){
        const [x,y,nx,ny,r,jitter]=rows[k],d=r*offset+jitter+rand()*.8
        c.lineTo(x+nx*d,y+ny*d)
      }
      c.strokeStyle=col;c.lineWidth=w;c.stroke()
    }
    for(const [x,y,,,r] of rows)dot(x,y,r+1.5,r+1.5,'#24252b')
    for(const [x,y,,,r] of rows)dot(x,y,r,r,'#554339')
    for(let j=0;j<width*3;j++){
      const start=Math.floor(rand()*rows.length)
      cut(start,min(rows.length,start+3+rand()*18),rand()*2-1,j%3?'#241f24':'#b89a74',.55+rand())
    }
    if(season===2&&width>3){
      const keep=seed
      cut(0,rows.length,points[2]>points[0]?-.85:.85,'#eee9d3',3)
      seed=keep
    }
  }
  try{
    layer()
    limb(31,[-12,20,4,-41,-3,-96,20,-124,16,-166,60,-208,63,-243,103,-279,89,-312,115,-353,110,-379])
    limb(18,[17,-145,-14,-189,-62,-195,-91,-230,-151,-253,-169,-284,-213,-305])
    limb(15,[51,-204,91,-228,156,-221,187,-241,221,-238,259,-259,315,-262])
    limb(10,[65,-240,29,-267,26,-302,-18,-325,-48,-366,-103,-392])
    limb(7,[-90,-227,-87,-283,-114,-311,-105,-331])
    limb(7,[98,-276,161,-309,196,-303,233,-326])
    limb(6,[111,-348,145,-370,160,-398,210,-410])
    limb(6,[16,-120,60,-152,115,-161,134,-181])
    for(const [x,y,X,Y] of [
      [-149,-253,-247,-240],[-160,-273,-235,-310],[-90,-272,-145,-345],
      [-82,-201,-160,-182],[-28,-192,-62,-255],[32,-264,-20,-283],
      [-25,-332,-147,-378],[-46,-361,-63,-416],[26,-301,25,-383],
      [92,-316,79,-398],[114,-357,185,-433],[156,-388,232,-393],
      [161,-307,235,-343],[190,-303,290,-302],[155,-222,207,-271],
      [218,-239,304,-269],[255,-256,317,-220],[107,-161,176,-198]
    ]){
      const dx=X-x,dy=Y-y
      limb(4,[x,y,x+.5*dx,y+.32*dy,X,Y])
      for(let j=0;j<8;j++){
        const u=rand(),a=x+dx*u,b=y+dy*u,v=a+rand()*69-32,w=b-12-rand()*35
        path('M'+a+' '+b+' q'+(v-a)*.8+' -4 '+(v-a)+' '+(w-b),null,'#332931',1.6)
        tips.push([v,w,rand()])
        if(season===2){
          line(v,w,v+sin(j*17)*11,w-7,ink,1)
          if(j%3===0)line(a,b-2,a+(v-a)*.47,b-6,'#fff5de',2.6)
        }
      }
    }
    const colors=[
      ['#1f3537','#304c44','#526744','#88915c'],
      ['#572f2b','#8a3924','#b9502c','#d6873e'],
      ['#566574','#819299','#cbcec0','#f5eddd'],
      ['#733e43','#b9746e','#e1a297','#ffe1ca']
    ][season]
    for(let k=0;season!==2&&k<2;k++){
      layer()
      for(const [x,y,u] of tips){
        if(Math.floor(u*2)!==k)continue
        for(let j=0;j<49;j++){
          const a=rand()*6.28,r=Math.sqrt(rand()),dx=cos(a)*r*31,dy=sin(a)*r*17
          const X=x+dx,Y=y+dy+.22*abs(dx)-j*.17
          const col=colors[Math.floor(limit(j/18+rand(),0,3))]
          if(season===3){
            const size=2+rand()*3.8
            for(let m=0;m<5;m++){
              const angle=a+m*1.257
              dot(X+cos(angle)*size*.64,Y+sin(angle)*size*.64,size*.59,size*.57,col)
            }
            dot(X,Y,1.1,1.1,'#863e36')
          }else{
            const d=dx*.37
            path('M'+X+' '+Y+' q-3 -6 '+d+' -12 q5 5 '+(-d)+' 12',col,'#272825',.55)
          }
        }
      }
    }
  }finally{c=screen}
  return {season,layers}
}
function plumTree(x,y,size,season){
  if(cherryPrint?.season!==season)cherryPrint=cutCherry(season)
  at(x,y,size,()=>{
    cherryPrint.layers.forEach((sheet,j)=>{
      const sway=j?sky.wind*2.2*sin(t*1.6+x+j):0
      c.drawImage(sheet,-330+sway,-508,720,540)
    })
  },x===118||x===2010||x===5290?-1:1)
}
function banner(x,y,s,col,mark){
  at(x,y,s,()=>{
    const sway=-sky.wind*28+sin(t*3+x*.01)*8
    path('M-41 0 H41 Q35 69 '+(sway+41)+' 148 q-41 7 -82 0 Q-46 74 -41 0Z',col,ink,2)
    path('M-36 6 Q-41 72 '+(sway-35)+' 143 M33 6 Q30 71 '+(sway+34)+' 144',null,'#fff1ba85',2)
    for(let j=-2;j<=2;j++){
      path('M'+j*12+' 3 q-5 74 '+sway+' 142',null,j%2?'#ffe3bd40':'#221e3838',2)
    }
    at(sway*.29,73,1,()=>crestMark(mark,cream))
  })
}
function crestMark(mark,color){
  if(mark==='bird')path('M-27 -11 Q-9 -9 0 -2 Q9 -14 26 -15 L9 0 L3 4 L9 17 L0 11 L-10 17 L-4 3Z',color,null)
  else if(mark==='shell'){
    path('M0 14 L-22 -2 Q-23 -13 -14 -12 Q-10 -20 -3 -15 Q5 -21 11 -14 Q23 -13 22 -1Z',color,null)
    for(let i=-1;i<=1;i++)line(0,11,12*i,-10,ink,1.5)
  }else{
    for(let j=-1;j<=1;j++)path('M-22 '+(j*10)+' q11 -10 22 0 t22 0',null,color,4)
  }
}
function stoneSteps(x,y,w,h){
  const count=Math.ceil(abs(h)/14)
  for(let i=0;i<count;i++){
    const u=i/count,X=x+w*u,Y=y+h*u
    at(X,Y,1,()=>{
      c.drawImage(buildings,40+(i*89)%1290,837,109,28,-46,-4,92,23)
      path('M-46 0 h92 l-6 -8 h-77Z','#d9bc8e',ink,1.4)
      line(-38,2,36,2,cream,1.8)
      line(-29,8,-28,17,ink,1)
    })
  }
}
function flurry(season){
  if(!season)return
  for(let j=0;j<(season===2?142:46);j++){
    const x=(j*317+1880-(sky.drift*(2+j%4)+sin(t*2+j)*32)%1880)%1880-70
    const y=(j*127+t*(42+j%6*7))%960-30
    if(season===2)dot(x,y,1+j%3,1+j%3,cream)
    else at(x,y,.65+j%5*.14,()=>{
      path('M-7 0 Q-1 -8 8 0 Q-4 6 -7 0Z',season===1?'#dc6227':'#ffd6bd',null)
    },1,j+t*2)
  }
}
function vat(x,color){
  at(x,790,1,()=>{
    path('M-69 -82 L-53 0 Q0 12 53 0 L69 -82Z','#aa6836')
    for(let j=-16;j<=16;j++)line(j*3.8,-73,j*3,-5,j%3?'#53251f77':'#fff0b896',1)
    for(let j=-4;j<=4;j++)line(j*15,-75,j*12,-4,ink,2)
    for(const y of [-61,-17])path('M-61 '+y+' q61 14 122 0',null,ink,7)
    dot(0,-82,69,16,'#e5b675',ink)
    dot(0,-82,62,11,color,ink)
    for(let j=0;j<3;j++)line(-38+j*19,-81+j*2,9+j*12+6*sin(t*3+j),-81+j*2,cream,1.3)
    line(31,-84,69,-154,ink,10);line(31,-84,69,-154,'#deb37a',6)
  })
}
function sleepingChild(i){
  const age=t-i.sleep,down=ease(age/.72),cover=ease((age-.35)/.54)
  const size=.73*(1+.09*i.growth),height=size*(1+.155*i.growth)
  const tilt=-down*PI/2,breath=sin((age-.75)*4)*1.6*cover
  const x=i.p.x+(247+80*height-i.p.x)*down
  const y=790-31*height+(734+31*height-790)*down-breath
  if(recovered[1])at(439,761,.68,spade,1,.46)
  if(recovered[0])at(416,758,.69,()=>pail(false))
  if(i.col||i.noun)at(388,766,.38,()=>{
    path('M-38 -29 H38 V28 L-36 34Z',i.col?dyes[i.col]:cream,ink,4)
    if(i.noun)crestMark(motifs[i.noun],i.col?cream:ink)
  },1,-.15)
  // Pivot at the hips, keeping the cheek on the pillow as the child grows.
  at(x,y,1,()=>{
    kid(.73,{...i.p,x:0,y:31*height,asleep:age>.48},i)
  },1,tilt)
  if(cover>0)at(380,770,cover,()=>{
    c.scale(1,1.26)
    path('M0 0 Q-8 -46 -47 -43 Q-76 -55 -107 -45 L-116 0Z','#33546a',ink,2.5)
    path('M-116 0 L-107 -45 L-94 -48 L-102 0Z','#e5d5ab')
    for(let j=0;j<3;j++)for(let k=0;k<4-j;k++){
      const a=-86+k*20,b=-9-j*13
      path('M'+a+' '+b+' q9 -14 18 0 m-14 0 q5 -8 10 0',null,'#b1c2b4',1.4)
    }
  },1,breath*.009)
}
function inletWorkshop(i){
  cottage(323,785,.94,'#45777a','shell')
  path('M213 765 H432 L456 789 H186Z','#e7b364')
  for(let j=0;j<28;j++)line(214+8*j,766,193+9*j,787,'#865f37',1)
  dot(247,759,32,14,cream,ink)
  // Use the cottage ridge ends once and repeat only the field of tiles.
  for(let x=850;x<=2250;x+=350){
    c.drawImage(buildings,315,230,24,330,x-11,524,22,266)
  }
  c.drawImage(buildings,211,14,261,214,778,406,155,133)
  for(let j=0;j<4;j++)c.drawImage(buildings,477,14,578,214,932+j*307,406,308,133)
  c.drawImage(buildings,1060,14,267,214,2160,406,158,133)
  c.drawImage(buildings,50,653,1430,25,837,534,1430,18)
  for(const [x,k] of [[930,'sovi'],[1190,'nelu']]){
    banner(x,545,1,dyes[k]);vat(x,dyes[k])
  }
  villager({x:1500,y:790,vx:0,phase:0,face:i.p.x<1500?-1:1},'#317278',false,i.printed>t-1.5?.85:.25)
  at(1820,785,1,()=>{
    at(0,-70,1,()=>wicker(81,70,70))
    for(let j=0;j<10;j++)at(sin(4*j)*53,-77-j*3,1.1,()=>shell(j%5),1,j)
    at(0,-185,1.7,()=>crestMark('shell',cream))
  })
  for(const x of [2030,2152])line(x,536,x,625,ink,3)
  const flight=ease((130-abs(i.p.x-2090))/90)
  for(let j=0;j<4;j++){
    if(j===3&&trailBird.found)continue
    const f=flight*.8+.2*sin(t*2+j)
    at(2080+j*27-22-93*f,611-69*f-j*10,1,()=>{
      if(f>.35)at(0,0,.96,()=>{c.scale(1,.74+.32*sin(t*14+j));crestMark('bird',ink)})
      else{
        path('M-14 1 L-30 9 L-26 1 L-33 -3 L-8 -4 Q8 -21 18 -7 L26 -4 L15 -2 Q7 14 -14 1Z',ink)
        dot(4,2,10,5,cream);dot(11,-7,2,2,cream)
      }
    })
  }
  path('M2015 613 Q2090 637 2172 608 Q2140 710 2041 666Z','#986441')
  for(let j=0;j<26;j++)line(2032+j*4,629+j%4*6,2060+j*4,646+j%3*10,'#dcaf69',2)
  stoneSteps(900,420,-210,370);stoneSteps(2190,420,210,370)
  for(const x of [2370,2600]){
    timber(x,420,x,796,22)
    timber(x,545,x-124,420,12)
  }
  gate(2450,420,.94)
  timber(2190,418,2650,418,16)
  // Short children can brush the tassel. A longer reach raises the blind.
  const bottom=276+72*ease(i.rope*2)
  line(2580,197,2580+4*sin(t),bottom,ink,10)
  line(2580,197,2580+4*sin(t),bottom,'#e3aa53',6)
  dot(2580,bottom,10,12,red,ink)
  for(let j=0;j<8;j++)line(2576+j,bottom+6,2568+j*3,bottom+29,'#c9371c',2)
  if(trailBird.found&&i.rope<1){
    const u=i.guide?ease((t-i.guide)/1.85):0
    const dip=u===1?max(0,cos(t*3))**4:0
    redThroat(2130+418*u+12*dip+240*i.rope,606-370*u-84*sin(PI*u)+40*dip-310*i.rope,1.1,u>0)
  }
  path('M2572 195 Q2650 208 2700 214',null,ink,4)
  for(const x of [2702,3106]){
    timber(x,218,x,796,20)
    timber(x,283,x+(x===2702?66:-66),220,10)
  }
  const h=413*(1-ease(i.rope))
  at(2700,220,1,()=>{
    timber(-8,-4,422,-4,16)
    path('M0 0 H410 V'+h+' H0Z','#cb9657')
    for(let j=2;j<h;j+=7)line(0,j,410,j,'#6f4527',1.6)
    for(const x of [12,86,321,398])line(x,0,x,h,ink,4)
    line(0,h,410,h,ink,9)
    for(let j=0;j<18;j++)line(j*22+14,0,j*22+13,h,'#4b221955',1.5)
    if(h>100)at(205,h/2,1.7,()=>crestMark('bird','#703927'))
  })
}
// The opposite bank is finite. Its roofs span about 36 px versus 448 px
// at the inlet cottage, and the painted bank pans 350 px per 3750 px.
function inletProjection(y){
  const bank=36/448, near=(y-455)/(825-455)
  return bank+(1-bank)*near
}
function inletBoat(x,depth,mark=false,bob=0){
  hull(x,depth+bob,1.22*inletProjection(depth),mark)
}
function inletDraw(){
  const i=inlet,p=i.p,s=i.season
  if(!lit&&dusk.naturalWidth)c.drawImage(dusk,0,0,1600,900)
  c.fillStyle=['#eac38114','#d8531522','#82bce555','#f8d3cf34'][s];c.fillRect(0,0,1600,900)
  // Compose this fleet from the shrine viewpoint. The marked sail shares
  // a channel with ordinary boats, including the way it moves past the posts.
  const offshore=(x,y,marked=false)=>{
    const screen=x+(1900-i.cam)*inletProjection(y)
    if(screen>-110&&screen<1710)inletBoat(screen,y,marked,1.6*sin(2*t+x*.01))
  }
  offshore(-320,520)
  offshore(120,528)
  offshore(735,511)
  offshore(2260,496)
  offshore(543,548)
  if(i.rope>0&&!followingTow(i)){
    const x=1055+24*sin(t*.53)-(i.cam-1900)*inletProjection(548)
    inletBoat(x,548,i.passage.pilot,1.5*sin(2*t))
    towTimber(x-166,547,.63,x-48)
  }
  offshore(1390,592)
  if(followingTow(i))passageChannel(i)
  c.save();c.translate(-i.cam,0)
  const choices=i.choices
  if(choices?.listener===3170&&t-choices.from<5){
    const age=t-choices.from
    c.save()
    c.globalAlpha=ease(age*2)*ease((5-age)*2)
    choices.samples.forEach((design,j)=>{
      const x=3590+196*(j-(choices.samples.length-1)/2)
      inletBoat(x,617,design,3*sin(t+j))
    })
    c.restore()
  }
  if(i.cam<3140){
    plumTree(88,773,1.12,s)
    inletWorkshop(i)
    if(i.cloth){
      const u=ease((t-i.cloth.from)/1.25)
      for(const x of [1050,2010])line(x,200,x,418,ink,9)
      line(1050,218,2010,218,ink,5)
      for(let j=0;j<10;j++)if(!i.upper||abs(1100+j*95-p.x)>=125||abs(p.x-1550)>=530)banner(1100+j*95,218,1.09*u+.001,i.cloth.color,i.cloth.mark)
      for(let j of [-1,1])banner(1500+114*j,550,u+.001,i.cloth.color,i.cloth.mark)
    }
    const host=i.host,walking=abs(host.vx)>12
    const reach=walking?0:i.trip?.82+.36*sin(t*6):.75+.16*sin(t*3)
    villager(host,'#853f30',false,reach)
    if(!walking&&!i.trip&&!host.gift)at(host.x+host.face*57,708-72*reach,1.3,()=>shell(0))
    if(lane?.arrived)inletBoat(-64,816,{mark:'shell',color:dyes.nelu})
  }
  if(i.cam>1500){
    const waving=i.trip||i.answer||i.boat&&t-i.boat.from<3.7
    villager({x:3170,y:790,vx:0,phase:0,face:waving||p.x>3170?1:-1},'#315571',false,waving?.92:.15,true)
    line(3440,785,3440,685,ink,20);line(3436,782,3436,684,'#ac6031',8)
    for(let j=0;j<5;j++)line(3424,710+j*6,3456,712+j*6,cream,4)
    if(i.boat){
      const approach=ease((t-i.boat.from-1)/2.5)
      const x=i.trip?p.x:i.far?4670:3500+775*(1-approach)
      const y=617+208*approach
      inletBoat(x,y,i.boat,4*sin(t*3))
      if(followingTow(i))towTimber(x-316,y,1.2,x-151)
    }
  }
  if(i.cam>2800&&i.boat){
    if(followingTow(i))passageArt(i)
    else{
      cottage(5080,789,1.04,i.boat?.color||ink)
      for(let j=0;j<4;j++)banner(4950+j*88,519,1,i.boat.color,i.boat.mark)
    }
  }
  if(i.cam>2800&&!followingTow(i))plumTree(5290,785,1.26,s)
  quay(-10,3450);quay(4730,followingTow(i)?5040:5410)
  if(i.choices&&i.choices.listener!==3170&&t-i.choices.from<5){
    const {listener,samples,from}=i.choices
    const u=ease((t-from)*2)*ease((from+5-t)*2)
    samples.forEach(({color,mark},j)=>{
      const x=listener+u*100*(j-(samples.length-1)/2)
      banner(x,551,.72*u+.001,color,mark)
    })
  }
  if(i.sleep)sleepingChild(i)
  else at(p.x,p.y-(i.hop||0),1,()=>{
    dot(0,(i.air?790-p.y:0)+(i.hop||0),29,5,'#392b3055')
    kid(.73,{...p,x:0,y:0},i)
  })
  if(!i.sleep&&!i.passage.row&&!i.passage.work&&(i.col||i.noun)){
    at(p.x-29*p.face,p.y-55-i.growth*14,.46,()=>{
      path('M-38 -29 H38 V28 L-36 34Z',i.col?dyes[i.col]:cream,ink,4)
      if(i.noun)crestMark(motifs[i.noun],i.col?cream:ink)
    },1,.18*sin(t*4))
  }
  if(i.upper&&i.cloth&&abs(p.x-1550)<530){
    for(let j=0;j<10;j++){
      const x=1100+j*95,dx=x-p.x
      if(abs(dx)<125)at(x,218,1,()=>banner(0,0,1.09,i.cloth.color,i.cloth.mark),1,-.46*Math.sign(dx)*ease(1-abs(dx)/125))
    }
  }
  if(!i.sleep&&i.host.gift&&!i.passage.row&&!i.passage.work)at(p.x+24*p.face,p.y-55-(i.hop||0),.84,()=>shell(0))
  const v=i.voice
  if(v?.end>t){
    const x=limit(v.x??p.x,i.cam+115,i.cam+1485),y=v.y??(p.y-151-i.growth*26)
    if(captions){
      dot(x,y,92,26,cream,ink);c.fillStyle=ink;c.font='italic 32px Georgia';c.textAlign='center'
      c.fillText(v.text,x,y+10)
    }else for(let j=-1;j<=1;j++)line(x+31,y+j*8,x+46,y+j*17,cream,4)
  }
  c.restore();flurry(s)
}

function towTimber(x,y,s,bow){
  const bob=2*sin(t*3+.7)
  path('M'+x+' '+(y-17*s+bob)+' Q'+((x+bow)/2)+' '+(y+7)+' '+bow+' '+(y-19*s),null,ink,2)
  at(x,y+bob,s,()=>{
    path('M-77 -42 L-32 -31 L-47 -56 Q0 -44 62 -53 L48 -5 Q0 3 -54 -4Z','#984228')
    path('M-48 -45 Q5 -36 55 -44 L46 -11 H-35Z',cream)
    at(5,-29,.87,()=>crestMark('bird',red))
    line(-70,0,67,0,cream,3)
  },1,.055*sin(3*t))
}
// Draw the channel as two retreating banks. Their inner edges and the wash
// share a contour, leaving the moving inlet visible between them.
function shoal(sand){
  const cut=1-sand
  for(const side of [-1,1]){
    const shore=new Path2D()
    for(let y=-25;y<=80;y+=2){
      const spine=24+.23*y+6*sin(y*.08)
      const span=36+12*cos(.085*y)+3*sin(.34*y+side)+2*cos(.68*y)
      // The first scoop opens a notch on the near side. Only the
      // second breaks through to the sheltered water behind the bar.
      const inletWidth=ease((y-59+cut*96)/19)
      const x=spine+side*(inletWidth*cut*span-.5)
      shore.lineTo(x,y)
    }
    const bank=new Path2D(shore)
    bank.lineTo(side*230,80);bank.lineTo(side*230,-25);bank.closePath()
    c.save();c.clip(bank)
    c.drawImage(harbour,14,814,742,96,-174,-21,388,96)
    if(cut){
      c.save()
      c.clip(new Path2D('M-30 -2 Q24 -16 67 -4 L120 -6 L120 52 Q86 68 46 59 L-30 60Z'))
      c.beginPath();c.rect(-32,61-cut*96,160,110);c.clip()
      c.globalAlpha=ease(cut*4)
      for(const [color,width] of [['#72452855',17],['#51433077',8],['#fbe9c6',3+sin(t*3)]]){
        c.strokeStyle=color;c.lineWidth=width;c.stroke(shore)
      }
      c.setLineDash([6,9,3,5]);c.lineDashOffset=-t*12
      c.strokeStyle='#ffebbdaf';c.lineWidth=6;c.stroke(shore)
      c.restore()
    }
    c.restore()
  }
  if(sand>0)at(36-61*cut,0,1,()=>{c.scale(.3+.7*sand,sand);sandPile(-76,99,74)})
}

// The front gunwale masks the bilge. As the level falls, the thwarts
// reappear and the remaining water collects in the middle of the hull.
function bilge(level){
  if(!level)return
  c.save()
  c.clip(new Path2D('M-139 -17 Q-75 -21 0 -20 Q86 -22 135 -21 C85 14 -96 15 -139 -17Z'))
  const width=119*Math.sqrt(level),surface=3-20*level
  const pool=new Path2D()
  for(let j=0;j<=44;j++){
    const u=j/22-1
    pool.lineTo(width*u,surface+8*u*u+1.7*u*sin(t*3)+.75*cos(u*10-t*3))
  }
  pool.lineTo(width,12);pool.lineTo(-width,12);pool.closePath()
  c.clip(pool)
  const wash=c.createLinearGradient(0,surface,0,7)
  wash.addColorStop(0,'#203641');wash.addColorStop(.37,'#52727a');wash.addColorStop(.78,'#869387');wash.addColorStop(1,'#354653')
  c.fillStyle=wash;c.fillRect(-130,-24,260,40)
  for(let j=0;j<46;j++){
    const x=111*sin(j*19)+5*sin(t*2+j),y=surface+j%22+sin(j+t*3)
    line(x,y,x+7+12*cos(j)**2,y-.6,j%4?'#20384880':'#ffe7bccc',1.2)
  }
  c.restore()
}
function pourWater(progress,span,drop){
  // A short stream breaks into drops as the last of the water leaves.
  for(let j=0;j<32;j++){
    const u=(progress-j*.008)/.27
    if(u<0||u>1)continue
    const x=u*span,y=u*(drop*u-65*(1-u))
    const r=1+3*(1-u)
    dot(x+u*6*sin(j),y+u*6*cos(j*7),r+1,r,'#36616cbd')
    dot(x,y-1,r,r*.66,j%3?'#f9ebcb':'#a5c2ba')
  }
}

// Work in the child's local coordinates. The upper grip, lower grip and
// blade lie on one shaft. The return stroke lifts and feathers the blade.
function paddlePose(row){
  const phase=strokePhase(row),drive=sin(phase),reach=cos(phase)
  const lift=max(0,-drive),sweep=.59*reach
  const x=4+8*reach,y=-79+9*drive
  const dx=sin(sweep),dy=cos(sweep)*(1-.29*lift)
  return {x,y,dx,dy,lift,lowX:x+38*dx,lowY:y+38*dy}
}
function paddleArm(side,o){
  const x=side<0?o.x:o.lowX,y=side<0?o.y:o.lowY
  const shoulder=side*21,ex=(shoulder+x)*.5+side*11,ey=(y-75)*.5+13
  for(const [color,w] of [[ink,15],[skin,11]]){
    line(ex,ey,x,y,color,w);dot(ex,ey,w/2,w/2,color)
  }
  at(shoulder,-75,1,()=>{
    const d=hypot(shoulder-ex,ey+75)
    c.scale(1,d/22)
    path('M-10 -4 Q0 -12 10 -4 L12 24 Q0 27 -12 23Z',red)
    path('M-10 18 Q0 21 11 19',null,cream,3)
  },1,Math.atan2(shoulder-ex,ey+75))
}
function paddle(o){
  const {x,y,dx,dy,lift,lowX,lowY}=o
  const water=58+2*sin(7*t),depth=y+174*dy-water
  const contact=x+dx*(water-y)/dy
  c.save()
  if(depth>0){
    c.beginPath();c.rect(-200,-160,400,160+water);c.clip()
  }
  at(x,y,1,()=>{
    c.scale(1,hypot(dx,dy))
    path('M-3 -7 Q0 -11 3 -7 L4 116 H-4Z','#bd8044',ink,2.2)
    line(-1,-5,-1,113,'#f6ce87',1.6)
    at(0,106,1,()=>{
      c.scale(1-.68*lift,1)
      path('M-3 0 Q-5 10 -11 18 L-14 62 Q-1 71 14 62 L11 18 Q5 10 3 0Z','#ae6534',ink,2.4)
      path('M0 4 L-8 20 L-10 60 L-2 63Z','#e2a65b',null)
      path('M3 10 L6 21 L8 56 M-5 24 L-6 55 M0 1 V62',null,'#623722',1.2)
      path('M-11 48 Q0 52 11 48',null,cream,2.6)
    })
  },1,-Math.atan2(dx,dy))
  c.restore()
  for(const [a,b] of [[x,y],[lowX,lowY]]){
    dot(a,b,7.5,7,skin,ink)
    path('M'+(a-4)+' '+b+' l7 1 m-6 2 l5 1',null,'#914f37',1)
  }
  if(depth>0)at(contact,water,1,()=>{
    c.globalAlpha=limit(depth/9)
    path('M-23 1 Q-12 -5 1 0 T27 -1 M-13 5 q17 4 37 -1',null,cream,2)
    for(let j=0;j<13;j++){
      const u=(j*.37+t*2.5)%1
      dot((j%2?1:-1)*(10+26*u),-u*(1-u)*(17+j*3),2.3-u,1.6-u,cream)
    }
  })
}

function passageChannel(i){
  // Project the sailing channel and rock shelf independently of the quay.
  const pan=5200-i.cam
  const mast=854+pan*inletProjection(614)+475*sin(t*.21)
  inletBoat(mast,614,true,2*sin(2*t))
  c.save()
  c.translate(-5200+pan*inletProjection(644),0)
  c.drawImage(islets,0,0,1536,921,5695,213,650,431)
  // Broken reflections drift across the bases without moving the stone.
  for(const [x,width] of [[5700,338],[6070,270]]){
    for(let j=0;j<56;j++){
      const u=(j*.618)%1
      const y=644+j*.92+1.7*sin(j+t*2)
      const a=x+u*(width-50)+12*sin(t*1.5+j)
      line(a,y,a+18+42*sin(j*3.7)**2,y-.6,j<9?'#fff2cfcd':j%4?'#20324558':'#f6dfae72',j<9?2:1.6)
    }
  }
  c.restore()
}
function passageArt(i){
  const a=i.passage,w=a.work,h=a.helper
  const level=k=>(a[k]-(w?.key===k?ease(w.u)*(w.help?a[k]:1):0))/2
  const sand=level('sand'),water=level('water')
  plumTree(4815,790,.94,i.season)
  gate(4910,790,.86)
  quay(6550,7160)
  cottage(6830,790,1.06,'#354761','waves')
  // A boatwright's pattern for the stern, with the paint still incomplete.
  at(6840,752,1,()=>{
    for(const x of [-67,67]){
      timber(x,-90,x-22,38,12);timber(x,-90,x+22,38,12)
    }
    path('M-123 -112 Q0 -87 123 -112 L92 -4 H-92Z','#d9a362',ink,4)
    for(let j=0;j<6;j++)path('M-93 '+(-83+j*12)+' q87 7 186 0',null,'#995429',1.5)
    for(let j=0;j<26;j++){
      const x=-78+sin(j*1.5)*18,y=-85+j*3
      path('M'+x+' '+y+' q48 '+(7*sin(j))+' 163 0',null,j%3?'#71382066':'#ffe1a8a6',1)
    }
    at(0,-52,2,()=>crestMark('bird',red))
    path('M-122 -107 Q0 -86 121 -107',null,cream,6)
  })
  villager({x:6670,y:790,phase:0,vx:0,face:i.p.x<6670?-1:1},'#446a77',false,.5+.24*sin(t*2))
  at(5180,790,1,()=>shoal(sand))
  const x=a.row?i.p.x:a.across?6480:5440
  at(x,790+(a.row?i.p.y-790:2*sin(3*t)),1,()=>{
    c.drawImage(harbour,779,775,735,161,-157,-35,314,76)
    bilge(water)
    if(a.row){
      if(recovered[0])at(83*i.p.face,-38,.86,()=>pail(false))
      if(recovered[1])at(116*i.p.face,-16,.8,spade,1,1.23)
    }
    for(let j=0;j<36;j++){
      const u=sin(j*2.4),X=u*113+5*sin(t*3+j),Y=38-4*u*u+j%9+sin(j+t*3)
      line(X,Y,X+8+13*sin(j)**2,Y-.5,j%3?'#22394684':'#ffeabebe',1.6)
    }
  })
  if(!recovered[0]||!recovered[1]){
    const bailing=w?.help&&w.key==='water'&&w.u>0
    const reach=bailing?.15+.42*sin(PI*w.u):w?.help?.48+.38*sin(6*w.u):0
    villager(bailing?{...h,face:-1}:h,'#497575',false,reach,true)
    if(bailing){
      const angle=2.1*ease((w.u-.32)/.29)*(1-ease((w.u-.84)/.16))
      at(h.x-65,h.y-70-reach*72,1,()=>{
        at(0,0,1,()=>pail(w.u<.58),1,angle)
        at(-21*cos(angle)-14*sin(angle),14*cos(angle)-21*sin(angle),1,
          ()=>pourWater(w.u-.42,103,160),-1)
      })
    }
    if(w?.help&&w.key==='sand')
      line(h.x+56,682,5220,793-50*sin(PI*w.u),'#7e4525',12)
  }
  if(w?.key==='sand'){
    for(let j=0;j<24;j++){
      const u=limit(w.u*2.7-1.1-j*.023)
      if(u<=0||u>=1)continue
      dot(5170-117*u+12*sin(j),758+u*65-260*u*(1-u)+11*cos(j),3+j%3,3,'#dfa65a')
    }
  }
}
