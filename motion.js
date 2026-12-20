// 身体和脚以地面为基准，头、挎包保留原画。每个关节按步相求位置，显示帧率不决定步速。
const catMotion=(()=>{
  const tau=Math.PI*2,ink='#321c19',fur='#f8ae54',stripe='#b95e25',cream='#ffe2c3';
  const mix=(a,b,q)=>a+(b-a)*q;
  const limit=q=>Math.min(1,Math.max(0,q));
  const ease=(v,a,b)=>{const q=limit((v-a)/(b-a));return q*q*(3-2*q)};
  const outline=new Path2D('M0 0H500V250L420 254L382 269Q347 286 304 287Q238 290 176 259L0 276Z');
  const smiling=new Path2D('M276 173 Q309 152 336 169L335 202L284 204ZM350 156L396 139L407 180L354 190Z');
  const front=new Path2D('M0 0H490V239L333 268Q274 295 182 278L121 251L0 276Z');
  const back=new Path2D('M0 0H495V234L321 275Q257 296 179 281L0 251Z');
  const purse=new Path2D('M170 352Q167 343 184 334L254 354Q273 358 266 376L252 403Q248 421 228 417L178 402Q158 394 167 373Z');
  const chest=new Path2D('M-45 259Q-103 308 -95 381C-91 462 63 461 87 389Q107 321 55 259Z');
  const bib=new Path2D('M34 281C-29 285 -49 399 2 412Q68 422 77 333Q79 295 34 281Z');
  const line=(c,path,color,width)=>{c.strokeStyle=color;c.lineWidth=width;c.stroke(path)};
  function fill(c,p,color,edge=0){c.fillStyle=color;c.fill(p);if(edge)line(c,p,ink,edge)}
  function oval(c,x,y,rx,ry,color,edge=0,angle=0){
    c.beginPath();c.ellipse(x,y,rx,ry,angle,0,tau);c.fillStyle=color;c.fill();
    if(edge){c.lineWidth=edge;c.strokeStyle=ink;c.stroke()}
  }
  // 一步经过着地、蹬地、收腿、摆腿和伸脚。支撑段足底相对地面的速度为零。
  const keys=[[0,56,0,-.11],[.12,8,0,0],[.25,-44,0,.16],[.36,-91,22,.66],
    [.48,-110,54,1.06],[.595,-60,72,.86],[.715,29,65,.26],[.84,101,45,-.56],[.92,88,16,-.42],[1,56,0,-.11]];
  function step(u){
    u-=Math.floor(u);
    let i=0;
    while(keys[i+1][0]<u)i++;
    const a=keys[i],b=keys[i+1],p=keys[i?i-1:keys.length-2],n=keys[i+2]||keys[1],d=b[0]-a[0],v=(u-a[0])/d;
    const part=k=>{
      const m=(b[k]-p[k])/(b[0]-p[0]+(i?0:1))*d;
      const r=(n[k]-a[k])/(n[0]-a[0]+(i===keys.length-2?1:0))*d;
      return mix(a[k],b[k],v*v*(3-2*v))+v*(1-v)*((1-v)*m-v*r);
    };
    return [u<=.25?56-400*u:part(1),u<=.25?0:Math.max(0,part(2)),part(3)];
  }
  function tail(c,t,phase,e,rear){
    const beat=Math.sin(t*3.1),wave=Math.sin(phase*tau-1.15)*e;
    c.save();c.translate(rear?0:-57,393);
    c.rotate(.12+.13*beat+(rear?.32:.11)*wave);
    const p=new Path2D();p.moveTo(0,0);
    p.bezierCurveTo(-58,9,-71,-65+wave*26,rear?-143:-133,-46+19*beat+17*wave);
    line(c,p,ink,57);line(c,p,'#ed9c46',49);
    c.setLineDash([12,31]);c.lineDashOffset=-22;const old=c.lineCap;c.lineCap='butt';line(c,p,stripe,48);c.lineCap=old;c.restore();
  }
  // 以一条连续曲线画上臂和弯肘，末端独立旋转，掌尖与运动方向相随。
  function limb(c,sx,sy,kx,ky,x,y,angle,foot,far,pad=false){
    const r=foot?28:25;
    const p=new Path2D();p.moveTo(sx,sy);p.quadraticCurveTo(kx,ky,x,y);
    line(c,p,ink,2*r+8);line(c,p,far?'#ee9948':fur,2*r);
    c.save();c.translate(x,y);c.rotate(angle);
    if(foot){
      oval(c,5,0,36,22,far?'#f5d3b1':cream,4.2);
      oval(c,-12,-8,16,11,far?'#ee9948':fur);
      if(pad){oval(c,9,0,12,9,'#ef9285');for(let j=-1;j<=1;j++)oval(c,22-4*Math.abs(j),j*9,4,4,'#ef9285')}
      else line(c,new Path2D('M21 18q3 -7 -1 -11 M30 12q1 -6 -3 -10'),ink,2.3);
    }else{
      oval(c,0,0,25,25,cream,3.9);
      oval(c,-16,-9,12,14,far?'#ee9948':fur);
      line(c,new Path2D('M20 14Q14 8 10 10 M23 4Q17 -1 13 2'),ink,2.2);
    }
    c.restore();
  }
  function torso(c,rear){
    fill(c,chest,fur,5);c.save();c.clip(chest);
    if(!rear)fill(c,bib,cream);
    for(let i=0;i<3;i++){
      const y=317+i*34;
      oval(c,-91,y,37,7,stripe,0,.21-i*.16);
      if(rear)oval(c,88,y,34,7,stripe,0,-.2+i*.18);
    }
    if(rear)for(const x of [-19,0,19])oval(c,x,296,5,24,stripe,0,x*.01);
    c.restore();
  }
  function bag(c,sheet,phase,e,jump,rear){
    const v=phase*tau;
    const x=(rear?63:-51)-e*13*Math.sin(v-.84)-12*jump,y=376+e*7*Math.cos(v*2-.8)-14*jump;
    const p=new Path2D();p.moveTo(rear?-54:77,271);p.quadraticCurveTo(rear?0:48,351,x,y);
    line(c,p,ink,18);line(c,p,'#593c37',11);
    c.save();c.translate(x,y);c.rotate(-.25+e*(.17+.17*Math.sin(v+.3))+.09*jump);
    c.translate(-216,-377);c.clip(purse);c.drawImage(sheet,151,327,126,101,151,327,126,101);c.restore();
  }
  function collar(c,rear){
    oval(c,3,269,70,24,'#c63835',4);
    if(rear)return;
    oval(c,47,292,18,18,'#ffbe38',4.5);oval(c,41,285,5,4,'#fff8c2');oval(c,52,294,4,4,ink);
    c.beginPath();c.moveTo(51,295);c.lineTo(49,308);c.lineWidth=2.6;c.strokeStyle=ink;c.stroke();
  }
  function head(c,sheet,cast,turn,close,angle,rear){
    c.save();c.translate(rear?0:6,279);c.rotate(angle);c.translate(rear?-253:-269,-282);
    if(rear){c.clip(back);c.drawImage(sheet,512,512,512,307,0,0,512,307)}
    else if(turn&&cast){
      c.translate(13,2);c.clip(front);c.drawImage(cast,512,0,512,300,0,0,512,300);
    }else{
      c.clip(outline);c.drawImage(sheet,0,0,512,300,0,0,512,300);
      if(close){c.clip(smiling);c.drawImage(sheet,0,512,512,300,0,0,512,300)}
    }
    c.restore();
  }
  function draw(c,sheet,o){
    const {x,y,size,t=0,phase=0,energy=0,dir=1,turn=0,jump=0,load=0,reach=0,cast,smile=false,back:rear=false,shadow=true,alpha=1}=o;
    const v=tau*phase,e=limit(energy),lift=Math.max(0,jump),f=size/460;
    const stride=e*(.5-.5*Math.cos(v*2-1.36)),bounce=(rear?11:23)*stride;
    const air=lift*103,dy=load*24+e*5-bounce-2.3*Math.sin(3.25*t);
    c.save();c.globalAlpha*=alpha;c.translate(x,y);c.scale(f*dir,f);c.translate(0,-475);
    c.lineCap='round';c.lineJoin='round';
    if(shadow){
      c.save();c.globalAlpha*=1-lift*.56;
      oval(c,0,475,138-23*lift,23-5*lift,'#52332e2e');oval(c,0,475,84-35*lift,12,'#482a321f');c.restore();
    }
    c.translate(0,-air);
    function leg(side){
      const [strideX,raise,angle]=step(phase+(side<0?.5:0));
      const tuck=rear?0:lift;
      const px=mix(side*39+e*(rear?side*7:strideX-side*23),side*102,tuck);
      const py=mix(452-raise*e*(rear?.5:.9)-Math.abs(angle)*e*5,side>0?438:413,tuck);
      const hip=side*34;
      limb(c,hip,392+dy,(hip+px)/2+(rear?side:1)*(11+raise*.24+load*16),421+dy*.31-raise*e*.57,px,py,
        rear?0:mix(angle*e,-.47*side,tuck),true,side<0,rear&&raise*e>18);
    }
    c.save();c.translate(0,dy);
    if(!rear)tail(c,t,phase,e,false);
    c.restore();
    leg(-1);leg(1);
    c.translate(0,dy);
    const lean=e*.085+load*.071+turn*.03;
    c.translate(0,384);c.rotate(lean);c.translate(0,-384);
    function arm(side){
      const near=side<0;
      const swing=Math.cos(v+.77)*(near?-1:1)*e;
      let px=side*(80+lift*55)+(rear?0:swing*70+e*29);
      let py=350-(rear?4:18)*e-22*Math.abs(swing)-lift*77;
      if(rear)py-=17*swing;
      if(near){px=mix(px,-111-9*lift,reach);py=mix(py,215-21*lift,reach)}
      limb(c,side*56,287,side*(85+lift*24)+swing*49-(near?reach*37:0),330+15*e-lift*40-(near?reach*33:0),px,py,
        Math.atan2(py-286,px-side*58),false,!near);
    }
    arm(1);torso(c,!!rear);bag(c,sheet,phase,e,lift,rear);
    if(reach<.21)arm(-1);
    if(rear)tail(c,t,phase,e,true);
    collar(c,rear);
    const blink=(t+1.04)%3.57;
    head(c,sheet,cast,turn>.32,smile||lift>.28||blink<.118,
      -.035*Math.sin(3*t)-.033*e*Math.cos(2*v-.3)-.142*lift+.101*load-.10*reach,rear);
    if(reach>=.21)arm(-1);
    c.restore();
  }
  // 以原画的颈圈为轴，把吃饼干、抱熊、打招呼的动作分为抬头和收势两段。
  const responses=new WeakMap();
  function release(el){responses.get(el)?.()}
  function respond(el,source,sheet,id,duration){
    if(!el||!source||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    release(el);
    const can=document.createElement('canvas'),c=can.getContext('2d');
    can.width=can.height=512;can.setAttribute('aria-hidden','true');
    el.append(can);el.classList.add('reacting');
    const cols=sheet==='cast'?3:2,w=source.naturalWidth/cols;
    const style=cols===3?id:6;
    const seams=[
      'L82 123Q119 144 168 112L230 105',
      'L82 123Q116 143 167 116L230 119',
      'L82 123Q128 151 169 103L230 134',
      'L86 132L126 131Q130 115 141 113Q142 98 161 98L230 97',
      'L82 122Q91 127 121 126Q130 101 151 114L165 118L230 139',
      'L49 114Q55 95 77 110L97 125L146 124L161 103Q176 97 180 112L230 113',
      'L82 123Q109 141 154 107L230 60'
    ];
    const seam='M0 142L65 132'+seams[style];
    const head=new Path2D(seam+'V0H0Z'),body=new Path2D(seam+'V230H0Z');
    const cel=()=>c.drawImage(source,id%cols*w,Math.floor(id/cols)*w,w,w,0,0,230,230);
    let start,frame;
    function end(){
      cancelAnimationFrame(frame);can.remove();el.classList.remove('reacting');responses.delete(el);
    }
    responses.set(el,end);
    function animate(now){
      start??=now;
      const t=(now-start)/1000,u=(now-start)/duration;
      if(u>=1||!el.isConnected||el.closest('[hidden]')){end();return}
      const hit=Math.sin(Math.min(1,t/.35)*Math.PI),settle=1-ease(u,.7,1);
      const bite=style===4?Math.sin(t*13.4)**2*settle:0;
      const nod=style===3?ease(t,0,.41)*settle:0;
      const turn=([-.055,-.055,-.051,.027,.017,-.029,.039][style]*hit
        +.035*nod+.024*bite+.019*Math.sin(t*5.8)*settle);
      c.setTransform(512/230,0,0,512/230,0,0);c.clearRect(0,0,230,230);
      c.save();c.translate(114,215);c.rotate((style===3?.037:-.032)*hit+.016*Math.sin(t*5)*settle);c.translate(-114,-215);
      c.save();c.translate(0,-1.2);c.clip(body);c.translate(0,1.2);cel();c.restore();
      c.save();c.translate(118,125+2*hit+1.3*nod+1.8*bite);c.rotate(turn);c.translate(-118,-125);
      c.clip(head);cel();c.restore();c.restore();
      if(style===4){
        for(let j=0;j<4;j++){
          const f=(t-.18-j*.42)/.48;
          if(f<0||f>1)continue;
          c.globalAlpha=1-f;
          oval(c,135+15*Math.sin(j*2)*f,118+f*f*55,2.2,1.8,'#ffcf77',1,j+f*5);
          c.globalAlpha=1;
        }
      }
      frame=requestAnimationFrame(animate);
    }
    frame=requestAnimationFrame(animate);
  }
  return {draw,step,limit,ease,mix,respond,release};
})();
