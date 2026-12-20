// 草坡的水彩底图、近处的花丛与飞絮分别按景深移动。两段草地共用同一只麦麦。
const meadowScene=(()=>{
  const {limit,ease,mix}=catMotion,pi=Math.PI,tau=2*pi;
  const frac=n=>n-Math.floor(n),rand=i=>frac(Math.sin(i*183.1+9.31)*4547.16);
  function oval(c,x,y,a,b,col,r=0){
    c.fillStyle=col;c.beginPath();c.ellipse(x,y,a,b,r,0,tau);c.fill();
  }
  function mist(c,x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,'#ffec9d00');
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }
  const flowers=[];
  function bloom(i){
    if(flowers[i])return flowers[i];
    const a=document.createElement('canvas');a.width=144;a.height=292;
    const c=a.getContext('2d');c.translate(72,285);c.lineCap='round';
    const side=i%2===0?-1:1;
    const stalk=new Path2D();stalk.moveTo(0,0);stalk.quadraticCurveTo(4,-139,28*side,-211);
    c.lineWidth=9;c.strokeStyle='#59713a';c.stroke(stalk);
    c.lineWidth=4;c.strokeStyle='#a4bc51';c.stroke(stalk);
    for(let j=0;j<5;j++){
      c.save();c.translate(3*side*j,-10-j*29);c.rotate((.47+.21*rand(i+21*j))*(j%2?-1:1));
      c.scale(.78+.35*rand(i+j),.72+.5*rand(i+j+11));
      c.fillStyle=['#8aa03e','#5c8538','#a5b343','#5d8136','#789a37'][j];
      c.fill(new Path2D('M0 0Q-23 -32 1 -81Q18 -54 0 0'));
      c.fillStyle='#d6d8689c';c.fill(new Path2D('M0 -1L0 -79Q13 -50 0 -1'));c.restore();
    }
    c.translate(28*side,-211);c.rotate(side*.3);c.scale(.92,.74+.23*rand(i+70));
    const colors=[['#fffce4','#dad3c4','#fff6c8'],['#ffb3b4','#bf5b66','#f07885'],['#ffd357','#c78027','#ffad38'],['#fff5f2','#df9192','#ffb6b6']];
    const [light,edge,deep]=colors[i%4];
    const count=i%4===0?12:8;
    for(let j=0;j<count;j++){
      c.save();c.rotate(j*tau/count+.24);c.scale((12/count)**.5,.83+.16*rand(j+i));
      c.lineWidth=1.5;c.strokeStyle=edge;
      const petal=new Path2D('M0 -5C-19 -21 -11 -47 0 -40C12 -47 18 -18 0 -5Z');
      c.fillStyle=light;c.fill(petal);c.stroke(petal);
      c.fillStyle=deep;c.fill(new Path2D('M0 -9L-4 -31L0 -24L4 -36L3 -14Z'));c.restore();
    }
    oval(c,0,1,12,12,'#b87024');oval(c,0,-1,11,11,'#ffb730');
    for(let j=0;j<18;j++)oval(c,17*rand(j)-8,14*rand(31+j)-8,1.7,2,'#ffe683');
    return flowers[i]=a;
  }
  function border(c,w,y,t,scroll,near){
    const n=near?18:42;
    const offset=scroll*(near?1.72:.76);
    for(let i=0;i<n;i++){
      const id=i+(near?81:0);
      const x=frac((i+rand(id)*.81)/n-offset/2.2)*2.2-.1;
      if(x>1.13)continue;
      const scale=near?.23+.32*rand(id+133):.075+.112*rand(id+282);
      const sy=(near?1.045:.91)+.085*rand(id+29);
      const edge=near?1-.48*ease(Math.abs(x-.5),.44,.21):1;
      const h=w*scale*edge;
      c.save();c.translate(w*x,y*sy);
      c.rotate((rand(id+161)-.5)*.64+.09*Math.sin(t*2.8-7*x+id)+.08*Math.sin(t*1.5-x*4));
      c.drawImage(bloom(i%8),-h*.25,-h,h*.5,h);c.restore();
    }
  }
  const wing=new Path2D('M0 1C-3 -9 -19 -20 -22 -11Q-25 -3 -13 2C-20 12 -6 18 0 2Z');
  function butterfly(c,x,y,r,t,a){
    c.save();c.translate(x,y);c.rotate(.23*Math.sin(t*6)-.18);c.scale(r,r);c.globalAlpha=a;
    mist(c,0,0,38,'#ffffccbb');
    for(const side of [-1,1]){
      c.save();c.scale(side*(.24+.76*(.5+.5*Math.sin(t*31))),1);
      c.fillStyle='#ffb45a';c.strokeStyle='#994638';c.lineWidth=1.35;c.fill(wing);c.stroke(wing);
      oval(c,-12,-5,8,4,'#fff898',.63);oval(c,-8,6,5,3,'#ff7263',-.53);
      oval(c,-17,-9,2,2,'#fffbdd');c.restore();
    }
    oval(c,0,1,1.65,8,'#713b29');c.restore();
  }
  function wind(c,w,y,t,scroll,near){
    for(let i=0;i<(near?9:35);i++){
      const q=rand(i+16),p=rand(i+75),v=near?1.5:.8;
      const x=frac(q+t*(.047+p*.041)*v-scroll*v*.58)*1.14-.07;
      const b=frac(p+t*(.024+q*.029))*.99+.061*Math.sin(t*1.7+i);
      const r=w*(near?.012+p*.018:.002+q*.006);
      if(!near&&i%4){oval(c,x*w,b*y,r,r,'#ffffd690');continue}
      if(near&&b>.32&&b<.83&&Math.abs(x-.5)<.25)continue;
      c.save();c.translate(x*w,b*y);c.rotate(i+t*(1.79+p));c.scale(r,r*(.66+.41*Math.sin(t*4+i)));
      c.fillStyle=['#ffc3b9','#fff6cf','#ff92a2'][i%3];
      c.fill(new Path2D('M-1 0Q-.6 -1 1 -.5L.74 -.14L1 .1Q.4 1 -1 0Z'));c.restore();
    }
  }
  function paint(c,[bg,run,cast],pose,edge,scroll,b){
    const w=c.canvas.width,h=c.canvas.height,{t}=pose;
    const bh=edge*.969,aw=bg.naturalWidth,ah=bg.naturalHeight/2-9;
    const range=aw-ah*w/bh;
    const src=range*(.28+.49*scroll);
    c.drawImage(bg,src,2,aw-range,ah,0,0,w,bh);
    if(bh<h){
      const g=c.createLinearGradient(0,bh*.87,0,bh);
      g.addColorStop(0,'#92a03900');g.addColorStop(1,'#839037');
      c.fillStyle=g;c.fillRect(0,bh*.87,w,h);
    }
    mist(c,w*(.12-.26*scroll),edge*.168,w*.88,'#fff6ca75');
    wind(c,w,edge,t,scroll,false);
    border(c,w,edge,t,scroll,false);
    const {x,y,size,energy,dir}=pose;
    if(energy>.01){
      for(let i=0;i<10;i++){
        const f=frac(pose.phase*1.62+i*.32);
        const u=x-dir*size*(.06+f*(.24+.24*rand(i))),v=y-(1-f)*f*size*(.38+.4*rand(i+31));
        c.globalAlpha=energy*(1-f)*.83;
        oval(c,u,v,size*.025,size*.009,i%2?'#fff8be':'#a1be3b',i+f*3);
      }
      c.globalAlpha=1;
    }
    catMotion.draw(c,run,{...pose,cast});
    border(c,w,edge,t,scroll,true);
    wind(c,w,edge,t,scroll,true);
    butterfly(c,b.x,b.y,w/406,t,b.a??1);
  }
  // 积分得到带起步、巡航、刹车的连续位置曲线。步相只由跑过的距离决定。
  function travel(q,ramp=.2){
    q=limit(q);
    if(q>1-ramp)return 1-travel(1-q,ramp);
    if(q<ramp)return (q*q*q/(ramp*ramp))*(1-.5*q/ramp)/(1-ramp);
    return (q-.5*ramp)/(1-ramp);
  }
  function hop(u){
    const q=limit((u-.13)/.54);
    return {jump:4*q*(1-q),load:ease(u,0,.095)-ease(u,.095,.16)+.75*(ease(u,.63,.71)-ease(u,.71,.87)),reach:ease(u,.08,.32)-ease(u,.82,1.18)};
  }
  function film(c,images,t,still){
    const w=c.canvas.width,h=c.canvas.height;
    if(still)t=3.72;
    const q=travel((t+.33)/3.74,.19),d=ease(t,.12,3.76);
    const size=Math.min(w*(.29+.416*d),h*.407);
    const x=w*(-.14+.634*q+.16*Math.sin(q*pi)),y=h*(.618+.155*d);
    const pose={x,y,size,t,phase:6.35*q-1.49*q*q,dir:1,energy:1-ease(t,2.47,3.4),...hop(t-2.07)};
    pose.reach=Math.max(pose.reach,ease(t,2.29,2.66)-ease(t,3.8,4.47));
    pose.smile=t>3.16&&t<4.06;
    const float=ease(t,2.24,3.27);
    const b={x:mix(x+size*.55+w*.07*Math.sin(t*4),x+size*.18,float),y:mix(y-size*.83-h*(.06+.047*Math.sin(t*4.1)),y-size*1.025,float)-h*.165*ease(t,3.75,4.52)};
    paint(c,images,pose,h,q,b);
  }
  function create(canvas,button,sound,words,still){
    const c=canvas.getContext('2d'),area=canvas.parentElement;
    let images,raf,prior=null,t=0,w,h,edge,base,body,ratio,phase=0,energy=0,dir=1,turn=0;
    let at=.5,depth=0,scroll=.43,task=null,leap=-2,butterX=.72,butterY=.42;
    function resize(){
      if(!images)return;
      const r=area.getBoundingClientRect(),line=document.getElementById('dialogue').getBoundingClientRect();
      if(!r.width||!r.height)return;
      ratio=Math.min(devicePixelRatio||1,1.85,1480/r.height);
      canvas.width=w=Math.round(r.width*ratio);canvas.height=h=Math.round(r.height*ratio);
      edge=line.left>=r.right-2?h:Math.min(h,(line.top-r.top)*ratio);
      base=edge*.91;body=Math.min(w*.48,edge*.36);
      button.style.width=body*.78/ratio+'px';button.style.height=body*.97/ratio+'px';
      draw(0);
    }
    function face(next){
      if(dir===next)return;
      dir=next;turn=1;
    }
    function draw(dt){
      const prev=at,old=scroll,far=depth;
      if(task){
        const {start,from,to,duration,origin,ground,race}=task;
        const u=limit((t-start)/duration);
        const q=travel(u,race?.1:.23);
        if(race){
          const a=q*tau;
          // 从当前点绕一圈，左右极点自然减速，不把超出边界的路径截平。
          const bias=from-.5,radius=Math.sqrt(Math.max(0,.28*.28-bias*bias));
          at=.5+bias*Math.cos(a)+Math.sin(a)*radius*(from>.5?-1:1);
          depth=ground+(.5-.5*Math.cos(a))*(1-ground);
          scroll=origin+.82*(at-from);
          if(u>.79&&!task.jumped){task.jumped=true;leap=t;sound('cat')}
        }else{
          at=mix(from,to,q);depth=ground*(1-q);
          scroll=mix(origin,.19+.5*to,q);
        }
        if(u===1){task=null;words('点麦麦跳起来，点草地换方向。')}
      }
      const size=body*(1-.35*depth),x=at*w,y=base-edge*depth*.172;
      const dx=at-prev+(scroll-old)*.91;
      if(Math.abs(dx)>.0001)face(Math.sign(dx));
      const step=Math.hypot(dx*w,(depth-far)*edge*.172)/(size*400/460);
      const pace=dt?limit(step/(dt*1.55)):energy;
      const was=phase;
      phase+=step;energy+= (pace-energy)*(1-Math.exp(-dt*23));
      if(!task&&energy<.006)energy=0;
      if(!still.matches&&Math.floor(phase*2)!==Math.floor(was*2)&&t-leap>.67&&energy>.24)sound('step');
      turn=Math.max(0,turn-dt*4.75);
      const up=hop(t-leap);
      const pose={x,y,size,t,dir,phase,turn,energy,...up,smile:t-leap>.67&&t-leap<1.05};
      const f=still.matches?1:1-Math.exp(-dt*5);
      const bx=at+(dir*(task?.27:.22)+.059*Math.sin(t*2.8));
      butterX+=(Math.max(.07,Math.min(.93,bx))-butterX)*f;
      butterY+=((y-size*(1.08+.135*Math.sin(3*t)))/edge-butterY)*f;
      paint(c,images,pose,edge,scroll,{x:w*butterX,y:edge*butterY});
      button.style.transform='translate3d('+(x-.39*body)/ratio+'px,'+(y-.97*body-size*.225*up.jump)/ratio+'px,0) scale('+size/body+')';
    }
    function tick(now){
      if(!images)return;
      if(document.hidden||document.getElementById('sheet').open||document.getElementById('wishBox')?.open)prior=null;
      else{
        const dt=prior==null?0:Math.min(.065,(now-prior)/1000);prior=now;t+=dt;draw(dt);
      }
      if(!still.matches||task||t-leap<1.22)raf=requestAnimationFrame(tick);
    }
    function move(x,race=false){
      if(!images)return;
      let to=Math.max(.22,Math.min(.78,x));
      if(still.matches){
        if(race)to=at>.5?.22:.78;
        dir=to<at?-1:1;at=to;depth=0;task=null;energy=turn=0;draw(0);sound('step');return;
      }
      task={from:at,to,start:t,duration:race?3.85:.314+Math.abs(to-at)*1.07,origin:scroll,ground:depth,race};
      if(!race&&Math.abs(to-at)>.005)face(Math.sign(to-at));
      words(race?'追上那只小蝴蝶！':'跑过来啦！');
    }
    const observer=new ResizeObserver(resize);
    function stop(){
      cancelAnimationFrame(raf);observer.disconnect();images=null;task=null;prior=null;
      depth=turn=energy=0;leap=-2;canvas.width=canvas.height=1;
    }
    function start(){
      scroll=.19+.5*at;butterX=at+.19*dir;
      images=['horizon','run','cast'].map(artFiles.get);
      observer.observe(area);observer.observe(document.getElementById('dialogue'));
      resize();raf=requestAnimationFrame(tick);
    }
    still.addEventListener?.('change',()=>{
      if(!images)return;
      cancelAnimationFrame(raf);prior=null;task=null;energy=turn=depth=0;leap=-2;
      raf=requestAnimationFrame(tick);
    });
    function jump(){
      if(t-leap<.89)return;
      leap=t;sound('cat');words('哎呀，帽子！再跳一次？');
      if(still.matches){cancelAnimationFrame(raf);prior=null;leap=t-.77;draw(0);raf=requestAnimationFrame(tick)}
    }
    return {start,stop,move,jump,race:()=>move(at,true),other:()=>move(at>.5?.22:.78)};
  }
  return {film,create};
})();
