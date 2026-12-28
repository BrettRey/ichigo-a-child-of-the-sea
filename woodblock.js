'use strict'
// All positions are in the 1600 by 900 illustration, including on a smaller GPU surface.
const coast = (() => {
  const surface=document.getElementById('watercolour')
  const source=new Image()
  if(typeof shoreTexture==='string')source.src=shoreTexture
  const prints={shore:source}
  function register(name,url){
    if(!url)return
    prints[name]=new Image()
    prints[name].src=url
  }
  register('reach',typeof reachTexture==='string'&&reachTexture)
  register('after',typeof afterTexture==='string'&&afterTexture)
  register('gale',typeof galeTexture==='string'&&galeTexture)
  const scenes={beach:'shore',village:'shore',port:'reach',swim:'gale',landfall:'after',ferry:'reach'}
  const textures=new Map()
  let gl,program,uniforms,failed=false,ready=false
  const vertex=`#version 300 es
  out vec2 coord;
  void main(){
    vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
    gl_Position=vec4(p*2.-1.,0.,1.);
    coord=vec2(p.x,1.-p.y)*vec2(1600.,900.);
  }`
  const fragment=`#version 300 es
  precision highp float;
  uniform sampler2D block,fibres;
  uniform float time,wind,crosswind,surge,storm,rain,ebb,drift,flash,chop;
  in vec2 coord;
  out vec4 colour;
  const vec2 size=vec2(1600.,900.);
  const vec3 ivory=vec3(1.,.97,.84),indigo=vec3(.038,.115,.205);
  float sat(float x){return clamp(x,0.,1.);}
  vec3 printAt(vec2 p){return texture(block,p/size).rgb;}
  float noiseAt(vec2 p){return texture(fibres,p/256.).r;}
  float wash(vec2 p){return .56*noiseAt(p)+.28*noiseAt(p*2.1)+.16*noiseAt(p*4.3);}
  float band(float v,float width){return 1.-smoothstep(width*.42,width,abs(v));}
  float swash(float x,float phase){
    float normal=567.+sat((x-370.)/190.)*(69.+surge*31.+(46.+surge*51.)*sin(phase*1.04+x*.004)
      +14.*sin(phase*1.8-x*.011)+6.*cos(x*.034+phase));
    return mix(normal,478.+8.*sin(x*.016+phase),ebb*sat((x-384.)/190.));
  }
  // Soft-edged, moving blocks of shade. Distant hills are reached before the sand.
  float shadeAt(vec2 p){
    float depth=max(0.,p.y-400.);
    float q=(p.x+time*53.-depth*1.9)*.0046;
    return smoothstep(.13,.94,.50+.38*sin(q)+.21*cos(q*.47+time*.12));
  }
  vec3 atmosphere(vec3 base,vec2 p,float shade){
    float horizon=smoothstep(210.,412.,p.y);
    vec2 air=vec2((p.x+drift)/226.,p.y/110.);
    float vapour=wash(air)+.13*(noiseAt(air*11.)-.5);
    float bank=smoothstep(.06,.65,vapour+.36-horizon*.54+storm*.29);
    vec3 cloud=mix(vec3(.12,.20,.295),vec3(.58,.69,.74),vapour*.6+horizon*.57);
    cloud+=vec3(.32,.21,.10)*pow(horizon,7.);
    float veil=smoothstep(.45,.77,wash(air*vec2(.68,2.7)+vec2(time*.071,0.)));
    base=mix(base,vec3(.99,.93,.76),veil*.18);
    base=mix(base,vec3(.49,.69,.76),shade*.12);
    base=mix(base,cloud,storm*bank*.91);
    return base;
  }
  vec3 water(vec2 p,float depth,float shade){
    float x=p.x,y=p.y;
    float swell=smoothstep(414.,650.,y);
    vec2 uv=vec2(x*.013,(y-415.)*.088);
    float flow=wash(uv+vec2(drift*.017,-time*1.08));
    float small=noiseAt(uv*vec2(3.,4.8)+vec2(drift*.032,-time*3.1));
    // Wind scuds across the longer shoreward swell. A broken light edge
    // and the trough beneath it come from the same short wave.
    vec2 fetch=vec2((x+drift*1.5)*.010,y*.056-time*.51);
    float gust=wash(fetch);
    float rough=chop*smoothstep(0.,34.,depth)*smoothstep(426.,472.,y)*(.58+.74*gust);
    float wave=sin(y*.315-(x+drift*1.45)*.024+gust*6.2+flow*2.7);
    float crest=sin((y-417.)*.177-time*2.7+flow*4.7+.55*sin(x*.023+time));
    float bend=(flow-.5)*16.+crest*2.+(small-.5)*2.3+wave*rough*5.;
    float roller=sin((y-417.)*.089-time*2.4+.9*sin(x*.008)+.52*flow);
    bend+=surge*roller*8.;
    float ripple=(.3+swell)*(.78+wind*.65);
    float sampleY=clamp(420.+(y-420.)*.67+bend*ripple,421.,548.);
    vec3 base=printAt(vec2(x+7.*(small-.5)*ripple,sampleY));
    vec3 reflected=printAt(vec2(x+bend*3.,clamp(408.-(y-415.)*.97+bend*2.,50.,412.)));
    float shallows=1.-smoothstep(2.,94.,depth);
    base=mix(base,reflected,.11+.17*flow);
    base=mix(base,vec3(.47,.82,.79),shallows*.64);
    base=mix(base,printAt(vec2(x+bend,730.+bend*2.)),shallows*shallows*.39);
    base=mix(base,indigo,shade*.25+storm*.47);
    base=mix(base,indigo,.39*rough*smoothstep(.08,.91,-wave));
    float whitecap=surge*smoothstep(440.,556.,y)*smoothstep(16.,53.,depth);
    base=mix(base,indigo,whitecap*.52*smoothstep(.2,.98,-roller));
    base=mix(base,ivory,whitecap*smoothstep(.76,.98,roller)*smoothstep(.27,.68,flow+.21*small));
    float breaking=smoothstep(.76,.99,wave)*smoothstep(.44,.69,gust+.28*(small-.5));
    float froth=smoothstep(.80,.96,small)*smoothstep(.51,.76,gust);
    base=mix(base,ivory,sat(rough*(.90*breaking+.64*froth)));
    // White and blue key lines are cut out of the same travelling swell.
    float line=band(crest-.87,.16)*smoothstep(.39,.64,small);
    base=mix(base,indigo,.20*line);
    float sun=band(x-1080.-178.*sin(time*.132)+bend*17.,135.+swell*325.);
    base+=vec3(.095,.075,.035)*sun*(1.-storm)*(1.-shade);
    float glint=smoothstep(.71,.92,small*.56+flow*.44+crest*.18);
    base=mix(base,ivory,glint*(.43+sun*.55)*(1.-.68*shade)*(1.-storm*.75));
    float roll=depth+5.*bend*.28+8.*sin(x*.009+time);
    float white=band(roll-43.-11.*sin(time*1.3),4.)*smoothstep(.38,.64,flow);
    white+=band(roll-84.,2.6)*smoothstep(.5,.72,small);
    float lace=wash(vec2(x*.054+time*.6,y*.15-time*2.5));
    white+=band(depth-4.,5.+lace*9.)*.8+band(depth-16.,14.)*smoothstep(.51,.68,lace);
    white+=band(depth-24.-bend,2.)*smoothstep(.44,.59,small);
    float spume=band(depth-5.,23.)*smoothstep(.72,.93,small);
    base=mix(base,ivory,sat(white+spume)*(.94-.29*storm));
    return base;
  }
  // Use the print's own colour and crest detail. Each viewpoint has its
  // own horizon and projection but shares wind, drifting shade and paper.
  uniform float scene,pan;
  vec3 crossing(vec2 p,bool morning){
    float x=p.x,y=p.y;
    float sun=morning?1140.:1080.;
    float horizon=morning?414.:470.;
    float shade=shadeAt(p);
    vec2 q=p;
    float air=1.-smoothstep(220.,morning?320.:250.,y);
    if(morning){
      float tree=1.-smoothstep(530.,650.,x);
      q+=wind*tree*vec2(6.,3.*sin(time*2.+x*.022))*air;
      q.x+=smoothstep(625.,715.,x)*air*26.*sin(time*.17);
    }else{
      float ribbons=1.-smoothstep(110.,211.,y);
      q.x+=ribbons*(24.*sin(time*.19)+5.*sin(y*.07+time*.42));
    }
    vec3 col=printAt(q);
    if(y<horizon+4.){
      if(morning)col=mix(col,atmosphere(col,p,shade),air*smoothstep(600.,690.,x));
      return mix(col,indigo,shade*(morning?.15:.085));
    }
    float z=(y-horizon)/(900.-horizon);
    vec2 uv=vec2((x+drift)*.013,(y-horizon)*.115-time*1.43);
    float current=wash(uv);
    float glimmer=noiseAt(uv*vec2(2.1,2.7)+time*.88);
    float wave=sin(.23*y-time*2.7+current*5.+.42*sin(x*.03+time));
    float tilt=(wave*2.3+(current-.5)*17.)*(.32+z)*(1.+wind);
    float sy=morning?min(542.,y):y;
    vec3 sea=printAt(vec2(x+tilt*.54,max(horizon+5.,sy+tilt)));
    vec3 mirror=printAt(vec2(x+tilt*2.,horizon-12.-z*285.+tilt*2.));
    sea=mix(sea,mirror,.09+.14*current);
    sea=mix(sea,indigo,shade*.2+.11*smoothstep(.51,.76,current));
    float light=band(x-sun+tilt*8.,86.+150.*z);
    vec3 shine=morning?ivory:vec3(1.,.72,.47);
    float glint=smoothstep(.67,.91,glimmer*.65+current*.35+.15*wave);
    sea=mix(sea,shine,(.19+.62*glint)*light*(1.-.45*shade));
    sea=mix(sea,ivory,.31*glint*band(wave-.9,.28));
    return mix(col,sea,smoothstep(horizon+4.,horizon+18.,y));
  }
  vec3 openSea(vec2 p){
    float x=p.x,y=p.y;
    // Anchor both the headland and the horizon. The ink curls around
    // the dark centre of the cloud bank above the offshore swell.
    float sky=1.-smoothstep(208.,397.,y);
    float land=smoothstep(1270.,1495.,x)*(1.-smoothstep(490.,577.,y));
    vec2 uv=vec2((x+drift*1.7)*.009,y*.053-time*1.15);
    float n=wash(uv);
    float s=smoothstep(401.,861.,y);
    float wave=sin(x*.011+time*2.3)+.5*sin(x*.023+time*2.7);
    float curl=sin(x*.017+time*1.15+y*.019);
    vec2 air=vec2(15.*sin(time*.85+y*.013),curl*7.)*sky;
    vec2 sea=vec2(9.*cos(time*1.85+y*.022)+8.*(n-.5),
      -wave*16.+(n-.5)*13.+4.*sin(x*.048+time*3.))*s;
    vec2 q=p+(air+sea)*(1.-land);
    vec3 col=printAt(q);
    // Carry the shingle already in the print out to the swimmer's landing.
    float sandEdge=514.+(x-1450.)*.09+4.*sin(x*.052+time*2.1)+2.*n;
    float shingle=smoothstep(1420.,1490.,x+8.*curl)*smoothstep(490.,516.,y);
    float washLine=551.+(x-1450.)*.08+7.*sin(time*1.52+x*.033)+n*5.;
    float strand=shingle*(1.-smoothstep(washLine-5.,washLine+3.,y));
    vec3 sand=printAt(vec2(1555.+26.*sin(.032*x)+6.*n,506.+n*12.));
    sand*=.76+.27*n+.09*noiseAt(p*.52);
    col=mix(col,sand,strand*smoothstep(sandEdge-8.,sandEdge+5.,y));
    col=mix(col,ivory,shingle*(.54*band(y-washLine,4.)+.32*band(y-washLine-8.,3.))*n);
    float rift=band(x-1202.+sea.y*1.4,118.+s*132.);
    float crest=smoothstep(.39,.78,col.g);
    float fleck=smoothstep(.61,.86,n+.23*sin(.35*y+x*.08+time*4.));
    col=mix(col,indigo,shadeAt(p)*(.16+.17*s)*(1.-crest));
    col=mix(col,ivory,(1.-land)*s*fleck*(.11+crest*.64+rift*.38));
    return col+vec3(.10,.073,.031)*rift*(.5+.5*curl)*(1.-land);
  }
  vec3 landfallPrint(vec2 p){
    float x=p.x,y=p.y;
    // The pine and clouds share a print. End cloud drift before the
    // outermost twig, then move only the three shelves of needles.
    float sky=(1.-smoothstep(260.,385.,y))*(1.-smoothstep(650.,835.,x));
    float low=band(y-(249.-.41*(x-880.)),25.)*(1.-smoothstep(1050.,1170.,x));
    float mid=band(y-(155.-.24*(x-980.)),31.)*smoothstep(940.,1000.,x)
      *(1.-smoothstep(1200.,1310.,x))*(1.-smoothstep(128.,141.,y)*smoothstep(1120.,1190.,x));
    float crown=band(y-53.,40.)*smoothstep(1160.,1250.,x)*(1.-smoothstep(1490.,1540.,x));
    float needles=max(low,max(mid,crown))*smoothstep(815.,885.,x);
    vec2 q=p+sky*vec2(sin(time*.18)*22.,3.*sin(x*.006+time*.26))
      +needles*wind*vec2(3.+sin(time*2.),3.*sin(x*.014+time*2.));
    vec3 col=printAt(q);
    float light=band(x-356.,220.);
    if(y<390.)return col+vec3(.12,.066,.018)*light*(.5+.5*sin(time*.34))*smoothstep(200.,390.,y);
    float coast=1.-smoothstep(1120.+(y-390.)*1.13,1190.+(y-390.)*1.13,x);
    float shore=565.+sat((1410.-x)/290.)*(68.+56.*sin(time*.89+x*.004)
      +14.*sin(time*1.64-x*.009)+6.*cos(x*.04+time));
    float d=shore-y;
    vec2 uv=vec2((x+drift)*.014,y*.098-time*1.33);
    float n=wash(uv);
    float bend=(n-.5)*9.+2.*sin(y*.22-time*2.6+x*.017);
    float sun=band(x-355.+bend*12.,118.+.3*(y-390.));
    vec3 gold=vec3(1.,.798,.476);
    vec3 sand=printAt(vec2(x,620.+(y-566.)*.82));
    float wet=1.-smoothstep(624.,714.,y+7.*sin(x*.017)+126.*smoothstep(1120.,1410.,x));
    sand=mix(sand,vec3(.16,.22,.29),wet*.45);
    sand+=gold*wet*sun*(.18+.17*n);
    // Fit the full incoming sheet within the painted water. Pull samples
    // offshore near the rocks so their texture never washes up on the sand.
    float sourceY=max(396.,396.+(y-396.)*.425+bend);
    float sourceX=x+bend-250.*smoothstep(1000.,1420.,x);
    vec3 sea=printAt(vec2(sourceX,sourceY));
    sea+=gold*sun*(.09+.36*smoothstep(.51,.75,n));
    sea=mix(sea,sand,.53*(1.-smoothstep(0.,54.,d)));
    float lip=d+bend*.78;
    vec3 paint=mix(sand,sea,smoothstep(-1.,2.,lip));
    float spray=noiseAt(vec2(x*.15+time,y*.25-time*2.));
    paint=mix(paint,ivory,.73*band(lip,2.+n*4.)+.36*band(lip-13.,4.)*n
      +.38*band(lip-6.,11.)*smoothstep(.59,.91,spray));
    return mix(col,paint,coast*smoothstep(390.,404.,y));
  }
  void main(){
    vec2 p=coord;
    if(scene>0.){
      vec3 rgb;
      if(scene==1.)rgb=crossing((p+vec2(490.+500.*pan,164.))*size/vec2(2590.,1760.),true);
      else if(scene==2.)rgb=crossing((p+vec2(350.*pan,64.))*size/vec2(1950.,1000.),false);
      else if(scene==3.)rgb=openSea(p);
      else if(scene==4.)rgb=landfallPrint(p);
      else rgb=crossing(p,false);
      rgb+=(noiseAt(p*vec2(.77,1.8))-.5)*.032+(noiseAt(p*vec2(.13,1.4))-.5)*.022;
      colour=vec4(rgb,1.);
      return;
    }
    float x=p.x,y=p.y;
    vec2 q=p;
    float paper=noiseAt(p*vec2(.77,1.8))-.5;
    float shade=shadeAt(p);
    float gust=crosswind*(.68+.32*sin(time*3.+x*.014));
    // Pin the pine at its trunk, and the two cloth panels at the lintel.
    float pine=(1.-smoothstep(157.,231.,y))*(1.-smoothstep(549.,655.,x))*smoothstep(36.,310.,x);
    q+=pine*gust*vec2(3.8+1.6*sin(.06*y+time*3.),3.*sin(.023*x+time*2.8));
    float cloth=smoothstep(342.,454.,y)*(1.-smoothstep(454.,474.,y))
       *smoothstep(129.,153.,x)*(1.-smoothstep(260.,288.,x));
    q+=cloth*gust*vec2(8.,5.*sin(time*3.+x*.081));
    float sky=smoothstep(578.,678.,x)*(1.-smoothstep(258.,340.,y));
    q.x+=sky*(1.-smoothstep(1435.,1595.,x))*(39.*sin(time*.139)+12.*sin(time*.31+y*.005));
    vec3 rgb=printAt(q);
    // Separate the dark pine needles and roof from the daylight behind them.
    float daylight=smoothstep(.39,.64,rgb.g+.18*rgb.b-.1*rgb.r);
    float skyMask=(1.-smoothstep(307.,411.,y))*mix(daylight,1.,smoothstep(540.,710.,x));
    skyMask*=smoothstep(178.,235.,y+.4*x)+(1.-smoothstep(178.,235.,y+.4*x))*daylight;
    if(y<416.){
      rgb=mix(rgb,atmosphere(rgb,p,shade),skyMask);
      rgb=mix(rgb,indigo,(1.-skyMask*.72)*(.19*shade+.46*storm));
      rgb+=vec3(.047,.034,.017)*(1.-shade)*(1.-storm);
    }else{
      float shore=swash(x,time);
      float depth=shore-y+2.1*sin(x*.084+time*3.)+paper*2.;
      float seaMask=smoothstep(369.,385.,x);
      if(y<444.||x<385.){
        rgb=mix(rgb,indigo,shade*.19+storm*.43);
      }
      if(y>424.&&seaMask>0.){
        vec3 pigment;
        if(depth>0.){
          pigment=water(p,depth,shade);
        }else{
          vec2 sand=p;
          sand.y=y<600.?y+187.:y;
          pigment=printAt(sand);
          float old=max(swash(x,time-1.),swash(x,time-2.));
          float fan=smoothstep(365.,590.,x);
          float wet=1.-smoothstep(0.,54.,y-max(old,569.+fan*(59.+41.*ebb)+7.*sin(x*.022)));
          wet=max(wet,rain*.73);
          wet*=smoothstep(372.,492.,x);
          vec2 w=vec2(x*.05,y*.27);
          float sheen=noiseAt(w+time*.13);
          vec3 mirror=printAt(vec2(x+sheen*21.,250.+sheen*75.));
          pigment=mix(pigment,pigment*vec3(.62,.69,.77)+mirror*.24,wet);
          float ripple=band(y-555.-15.*sin(x*.006+time)+5.*sin(x*.031),25.);
          pigment+=vec3(.24,.28,.29)*ripple*ebb*smoothstep(.76,.96,sheen);
          pigment=mix(pigment,indigo,.19*shade+storm*.43);
          pigment+=vec3(.12,.12,.10)*wet*smoothstep(.87,.99,sheen);
          pigment=mix(pigment,ivory,band(depth,4.)*.88);
        }
        rgb=mix(rgb,pigment,seaMask*smoothstep(424.,442.,y));
      }
    }
    // The unprinted paper stays fixed as the coloured blocks move.
    float grain=noiseAt(vec2(x*.13,y*1.4))-.5;
    rgb+=paper*.028+grain*.019;
    rgb=mix(rgb,vec3(.92,.95,.97),flash*.38);
    colour=vec4(rgb,1.);
  }`
  function setup(){
    gl=surface.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false})
    if(!gl){failed=true;return}
    program=gl.createProgram()
    for(const [type,body] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const shader=gl.createShader(type)
      gl.shaderSource(shader,body);gl.compileShader(shader)
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
      gl.attachShader(program,shader);gl.deleteShader(shader)
    }
    gl.linkProgram(program)
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
    gl.useProgram(program)
    uniforms={}
    for(const name of ['time','wind','crosswind','surge','storm','rain','ebb','drift','flash','chop','scene','pan'])
      uniforms[name]=gl.getUniformLocation(program,name)
    const samples=new Uint8Array(256*256)
    let seed=15
    for(let k=0;k<samples.length;k++){
      seed=(Math.imul(1664525,seed)+1013904223)>>>0
      samples[k]=seed>>>24
    }
    textures.clear()
    gl.uniform1i(gl.getUniformLocation(program,'block'),0)
    gl.uniform1i(gl.getUniformLocation(program,'fibres'),1)
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
    for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,key,gl.LINEAR)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,256,256,0,gl.RED,gl.UNSIGNED_BYTE,samples)
    ready=true
  }
  function bindPrint(image){
    gl.activeTexture(gl.TEXTURE0)
    if(textures.has(image)){
      gl.bindTexture(gl.TEXTURE_2D,textures.get(image))
      return
    }
    const texture=gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D,texture)
    for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE)
    for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,key,gl.LINEAR)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
    if(gl.getError()!==gl.NO_ERROR)throw Error('Could not load landscape texture')
    textures.set(image,texture)
  }
  surface.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;surface.hidden=true})
  surface.addEventListener('webglcontextrestored',()=>{failed=false})
  function paint(state,view='beach',pan=0){
    const image=prints[scenes[view]]
    if(failed||!image?.naturalWidth||gl?.isContextLost())return false
    try{
      if(!ready)setup()
      if(!ready)return false
      bindPrint(image)
      state={...state,scene:Object.keys(scenes).indexOf(view),pan}
      if(surface.hidden)surface.hidden=false
      const width=Math.round(Math.min(1600,Math.max(800,surface.clientWidth*devicePixelRatio))/16)*16
      if(surface.width!==width){surface.width=width;surface.height=width*9/16}
      gl.viewport(0,0,surface.width,surface.height)
      for(const name in uniforms)gl.uniform1f(uniforms[name],state[name])
      gl.drawArrays(gl.TRIANGLES,0,3)
      return true
    }catch(e){
      failed=true;surface.hidden=true
      console.warn('Using Canvas for '+view,e)
      return false
    }
  }
  // Read the daylight print once, before storm colours obscure the gaps
  // between the needles. Only test the small rectangle swept by each bird.
  let openings
  function clipFlight(x,y,state,moving){
    if(x>680||y>270)return
    if(!openings&&source.naturalWidth){
      const tile=document.createElement('canvas')
      tile.width=720;tile.height=264
      const ctx=tile.getContext('2d')
      ctx.drawImage(source,0,0,1600,900)
      const data=ctx.getImageData(0,0,720,264).data
      openings=new Uint8Array(720*264)
      for(let i=0;i<openings.length;i++){
        const [r,g,b]=[data[4*i],data[4*i+1],data[4*i+2]]
        openings[i]=b>157&&g>126&&b>=g-10 || r>190&&g>175&&b>146
      }
    }
    c.beginPath()
    if(!openings){
      c.rect(656,0,1600,900)
    }else{
      // Sample the same displaced coordinates as the pine and sky blocks.
      for(let j=max(0,Math.floor(y)-22);j<=y+17;j++){
        let start=-1
        const row=1-ease((j-157)/74)
        const cloud=39*sin(state.time*.139)+12*sin(state.time*.31+j*.005)
        for(let i=max(0,Math.floor(x));i<=x+46;i++){
          const sway=moving?row*(1-ease((i-549)/106))*ease((i-36)/274)*
            state.crosswind*(.68+.32*sin(state.time*3+i*.014)):0
          const u=i+sway*(3.8+1.6*sin(.06*j+state.time*3))+(moving?cloud*ease((i-578)/100):0)
          const v=j+sway*3*sin(.023*i+state.time*2.8)
          const clear=i>669||openings[Math.round(v)*720+Math.round(u)]
          if(clear&&start<0)start=i
          if(!clear&&start>=0){c.rect(start,j,i-start,1);start=-1}
        }
        if(start>=0)c.rect(start,j,x+47-start,1)
      }
    }
    c.clip()
  }
  return {paint,clipFlight,hide(){if(!surface.hidden)surface.hidden=true}}
})()

// One weather clock for the key blocks, the actors, rain and surf.
function conditions(time,age,ebb,study,previous,offshore){
  const cycle=time%150
  const front=!study&&!offshore&&age>0?beachFront(age):null
  const storm=study?ease((cycle-64)/41)*(1-ease((cycle-117)/30)):offshore?ease(age/12):front?.storm||0
  const shower=study?ease((cycle-90)/16)*(1-ease((cycle-115)/18)):offshore?.76:front?.rain||0
  const build=study?ease((cycle-90)/16)*(1-ease((cycle-117)/16)):
    offshore?1-ease(age/22)*.55:front?.wind||0
  const gust=ease(.52+.37*sin(time*1.31)+.23*sin(time*2.12))
  const wind=.25+.2*gust+.22*storm+build*(.65+1.18*gust)
  const crosswind=wind*(front?.direction??1),surge=front?.surge||0
  // Integrate the wind rather than multiplying the clock by its current
  // speed. A lull slows the rain without moving every drop backwards.
  const dt=previous?max(0,time-previous.time):0
  const travel=dt*(crosswind+(previous?.crosswind??crosswind))*.5
  const drift=(previous?.drift||0)+travel*43
  const rainTravel=((previous?.rainTravel||0)+travel*455+1800)%1800
  const target=ease((wind-.42)/1.77)
  const chop=previous?target+(previous.chop-target)*Math.exp(-dt*(target>previous.chop?2.6:.94)):target
  const flash=front?.flash||0
  return {time,storm,wind,crosswind,surge,rain:shower,flash,ebb,drift,rainTravel,chop}
}
function shadeAt(x,y){
  const q=(x+t*53-max(0,y-400)*1.9)*.0046
  return ease((.5+.38*sin(q)+.21*cos(q*.47+t*.12)-.13)/.81)
}
function tintActors(state){
  // The upper canvas is transparent. Only the ink already deposited is shaded.
  c.save()
  c.globalCompositeOperation='source-atop'
  const gradient=c.createLinearGradient(0,650,1600,650)
  for(let i=0;i<=32;i++){
    const amount=.09*shadeAt(i*50,650)+state.storm*.16
    gradient.addColorStop(i/32,'rgba(10,20,37,'+amount+')')
  }
  c.fillStyle=gradient;c.fillRect(0,0,1600,900)
  if(state.flash){c.fillStyle='rgba(241,247,251,'+state.flash*.36+')';c.fillRect(0,0,1600,900)}
  c.restore()
}
function rainPrints(state){
  if(state.rain<=0)return
  c.save()
  const count=105*state.rain
  for(let i=0;i<count;i++){
    const age=(t*2.1+i*.713)%1
    const x=382+(i*419+Math.floor(t*2.1+i*.713)*317)%1220
    const y=493+(i*227)%410
    c.globalAlpha=limit(count-i)*(1-age)*.72
    c.beginPath();c.ellipse(x,y,3+age*14,1+age*3,0,.1,5.6)
    c.strokeStyle=y<tide(x)?cream:'#3b5873';c.lineWidth=1.5;c.stroke()
  }
  c.restore()
}
