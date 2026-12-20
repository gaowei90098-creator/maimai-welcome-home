// 黄昏客厅的原画坐标为 627 × 627。颈圈、肩膀、嘴角和脚底分别是动作的支点。
const kittenFace=(()=>{
  const head=new Path2D('M0 0H627V298L406 327Q329 360 245 336L0 350Z');
  const body=new Path2D('M0 627V359L229 340Q323 353 407 326L627 304V627Z');
  const below=new Path2D('M0 0H394V324L411 369Q425 400 430 416H627V627H0Z');
  const ink='#361d1c',pink='#ff978a',tau=Math.PI*2;
  const {ease,limit}=catMotion;
  function stroke(c,d,width,color=ink){
    c.strokeStyle=color;c.lineWidth=width;c.stroke(new Path2D(d));
  }
  function fill(c,d,color,pen=0){
    const path=new Path2D(d);
    c.fillStyle=color;c.fill(path);
    if(pen){c.strokeStyle=ink;c.lineWidth=pen;c.stroke(path)}
  }
  function dot(c,x,y,rx,ry,color,angle=0){
    c.beginPath();c.ellipse(x,y,rx,ry,angle,0,tau);c.fillStyle=color;c.fill();
  }
  function eyelid(c,x,y,rot,shut){
    if(shut<=.03)return;
    c.save();c.translate(x,y);c.rotate(rot);
    const shade=c.createLinearGradient(0,-25,0,18);
    shade.addColorStop(0,'#ffb057');shade.addColorStop(1,'#ffbb6b');
    c.globalAlpha=limit(1.5*shut);
    fill(c,'M-35 -12Q-15 -33 8 -25Q30 -17 21 14L-17 17L-21 -3L-35 -3Z',shade);
    c.globalAlpha=shut;
    stroke(c,'M-22 5Q-6 -10 20 2',7.2);c.restore();
  }
  function face(c,mouth,closed,blush){
    if(blush>.02){
      c.save();c.globalAlpha=blush;
      for(const [x,y] of [[260,259],[425,222]]){
        dot(c,x,y,28,13,'#ff806c99',-.27);
        for(const n of [-1,0,1])stroke(c,'M'+(x+n*11-4)+' '+(y+5)+'l5 -11',3,'#b44540');
      }
      c.restore();
    }
    eyelid(c,283,227,-.24,closed);eyelid(c,384,204,-.27,closed);
    if(mouth>.025){
      c.save();c.translate(348,255);c.rotate(-.19);c.scale(.71+mouth*.29,.22+mouth*.78);
      fill(c,'M-25 5Q-11 12 2 -3Q12 9 23 4C21 57 -20 59 -25 5Z','#77323a',5);
      fill(c,'M-16 23Q-2 15 15 24C9 42 -8 45 -16 23Z',pink);c.restore();
    }
  }
  // 以肩、肘、掌心画出完整轮廓，举爪时露出肉垫。
  function reach(c,wave,listen,bob){
    const x=470+wave*26-10*listen;
    const y=375-wave*102-listen*39+bob*12;
    const elbow=454+32*wave;
    const sleeve=new Path2D();
    sleeve.moveTo(407,364);sleeve.quadraticCurveTo(elbow,375+wave*6,x,y);
    c.lineWidth=66;c.strokeStyle=ink;c.stroke(sleeve);
    c.lineWidth=56;c.strokeStyle='#f9ae54';c.stroke(sleeve);
    c.save();c.translate(x,y);c.rotate(-wave*1.2-.39*listen+.13*bob);
    const paw='M-18 -23Q-3 -38 12 -31Q29 -30 31 -15Q40 -7 33 6Q34 22 19 25Q9 38 -15 26';
    fill(c,paw,'#ffe1be');stroke(c,paw,5);
    if(wave>.37){
      dot(c,1,1,13,15,'#e9877e',.18);
      for(let j=-1;j<=1;j++)dot(c,21-7*Math.abs(j),j*15,5,6,pink);
    }else{
      stroke(c,'M29 -16Q25 -20 18 -18M34 6Q31 0 20 -2M19 25Q21 14 14 10',3.2);
    }
    c.restore();
    // 肩胛的虎斑顺着手臂摆动。
    c.save();c.translate(421,352);c.rotate(-wave*.28);fill(c,'M-23 -16L4 -13Q-10 -6 -7 14Q-16 10 -23 -16','#be662f');c.restore();
  }
  function paint(c,img,o){
    const {t,still,kind,age,happy,dir,mouth,hearing,tilt,sleepy,over}=o;
    const m=still?0:1,beat=age<0?0:Math.max(0,1-ease(age,.48,1.2));
    const start=ease(age,0,.14)*beat;
    const tickle=kind==='belly'?start:0,boop=kind==='nose'?start:0;
    const ring=kind==='bell'?start:0,five=kind==='paw'?start:0;
    const hop=kind==='feet'?4*limit((age-.08)/.44)*(1-limit((age-.08)/.44)):0;
    const giggle=tickle*(.42+.58*Math.sin(age*23)**2);
    const breath=Math.sin(t*3.18)*m,hum=Math.sin(t*5.2)*happy;
    const blink=(t+1.1)%3.86,shut=Math.max(happy,sleepy,tickle,boop,hop,.93*five,m*(ease(blink,0,.065)-ease(blink,.11,.196)));
    const open=Math.max(mouth,giggle,hop*.87,five*.51,over*.96,boop*.49);
    const lean=m*(.095*tilt+dir*.07*happy+.042*hum-.036*mouth+.09*hearing+.09*sleepy+.045*five);
    const lift=m*(breath*2.7+hop*44+giggle*13-.9*hum-9*boop);
    c.setTransform(c.canvas.width/627,0,0,c.canvas.width/627,0,c.canvas.height-c.canvas.width);c.clearRect(0,-100,627,727);
    c.save();c.lineJoin=c.lineCap='round';
    const cel=()=>c.drawImage(img,0,0,img.naturalWidth/2,img.naturalHeight/2,0,0,627,627);
    c.translate(311,594-hop*38*m);c.rotate(m*(tickle*Math.sin(age*24)*.029+tilt*.026));c.translate(-311,-594);
    c.save();c.clip(body);c.clip(below);cel();c.restore();
    const wave=five*(.96+.10*Math.sin(age*20)*m);
    const listening=hearing*.89+mouth*.42+hop*.36;
    // 先画躯干的连续侧边，再接上手臂。垂到身侧时掌心也在身体前面。
    fill(c,'M393 359Q427 375 427 424L402 423Z','#f9ae54');
    stroke(c,'M410 375 Q425 401 427 427',5);
    if(wave<.2)reach(c,wave,listening,.7*happy+.15*breath);
    if(ring>.02){
      c.save();c.translate(350,337);c.rotate(Math.sin(age*21)*.57*ring*m);
      dot(c,0,23,27,24,ink);dot(c,0,23,22,20,'#ffbf31');dot(c,-6,16,6,4,'#ffec95');dot(c,1,28,6,5,ink);stroke(c,'M1 29V43',3);c.restore();
    }
    c.save();c.translate(328,329-lift+hop*38*m+sleepy*6);c.rotate(lean);c.translate(-328,-329);
    c.clip(head);cel();face(c,open,shut,Math.max(happy,tickle,five,boop));
    c.restore();
    if(wave>=.2){
      reach(c,wave,listening,0);
      c.save();c.globalAlpha=five;
      for(let i=0;i<3;i++){
        c.save();c.translate(496,375-wave*102);c.rotate(i*.65-.69);
        stroke(c,'M0 -51V-74',10,ink);stroke(c,'M0 -51V-74',5,'#ffe276');c.restore();
      }
      c.restore();
    }
    c.restore();
  }
  return {paint};
})();

function createCompanion({heart,feed,sound,ready}){
  const $=id=>document.getElementById(id),room=$('room'),line=$('playLine');
  const still=matchMedia('(prefers-reduced-motion: reduce)'),{ease,limit}=catMotion;
  const can=document.createElement('canvas'),c=can.getContext('2d');
  can.width=582;can.height=668;can.className='liveKitten';can.setAttribute('aria-hidden','true');
  const now=()=>performance.now()/1000;
  let actor,raf,prior=-1,lastTouch=now(),kind='',since=-9,petUntil=-1,petDir=1,tilt=0,grin=0;
  let down=null,fade,over=0,suppress=null,repeats=0,lastDraw=0;
  function caption(text,seconds=2.5){
    clearTimeout(fade);line.textContent=text;line.hidden=false;
    fade=setTimeout(()=>{line.hidden=true},seconds*1000);
  }
  function visibleCat(){
    const place=room.dataset.place;
    if(!ready()||room.hidden||document.hidden||$('sheet').open||$('wishBox')?.open||!$('stage').hidden)return null;
    return place==='home'?(room.classList.contains('evening')?$('watch'):$('hero')):$(place)?.querySelector('.friend');
  }
  const voice=createEcho({wake});
  function dismount(){
    if(actor){actor.classList.remove('live');can.remove();actor=null}
  }
  function paint(ms){
    const t=ms/1000,next=visibleCat(),age=t-since;
    const play=voice.active||down||age<1.35||petUntil+.6>t;
    const on=next&&(play||next.dataset.cel==='poses0'&&!next.classList.contains('reacting'));
    if(actor!==next||!on)dismount();
    if(!on)return;
    if(!actor){
      actor=next;actor.classList.add('live');actor.append(can);
      prior=-1;lastDraw=0;
    }
    if(!play&&ms-lastDraw<(still.matches?500:32))return;
    lastDraw=ms;
    const dt=prior<0?.016:Math.min(.08,t-prior);prior=t;
    if(down&&!down.cookie&&t-down.began>.34)stroke(down.x+down.aim*.3);
    const aim=down?.aim||0;
    tilt+=(aim-tilt)*(1-Math.exp(-dt*16));
    grin+=((t<petUntil?1:0)-grin)*(1-Math.exp(-dt*12));
    const sleepy=play?0:ease(t-lastTouch,16,18)*(.96+.04*Math.sin(t*3));
    const vocal=voice.frame();
    kittenFace.paint(c,artFiles.get('poses'),{t,still:still.matches,kind,age,happy:grin,dir:petDir,tilt,
      hearing:vocal.listen,mouth:vocal.open,sleepy,over});
  }
  function loop(ms){
    paint(ms);
    if(actor||voice.active||down)raf=requestAnimationFrame(loop);else raf=0;
  }
  function wake(){
    lastTouch=now();
    if(!raf)raf=requestAnimationFrame(loop);
  }
  function reset(){
    voice.close();cancelAnimationFrame(raf);raf=0;
    if(down?.target.hasPointerCapture(down.id))down.target.releasePointerCapture(down.id);
    down=null;over=grin=tilt=0;petUntil=since=-9;kind='';line.hidden=true;
    $('cookieFly').hidden=true;clearTimeout(fade);dismount();wake();
  }
  // 姿势切换、放映、弹窗或重新进屋后，等原画回到站姿再恢复呼吸。
  const observer=new MutationObserver(wake);
  for(const el of [room,$('stage'),$('sheet'),$('wishBox'),...room.querySelectorAll('[data-do=cat]')]){
    if(el)observer.observe(el,{attributes:true,attributeFilter:['hidden','open','data-cel','data-place']});
  }
  document.addEventListener('visibilitychange',()=>document.hidden?reset():wake());
  window.addEventListener('pagehide',reset);
  window.addEventListener('pageshow',wake);
  const responses={
    head:['嘿，帽子要歪啦！','再摸摸，轻一点哦。','呼噜噜……好舒服。'],
    nose:['阿嚏！谁碰了我的鼻尖？','痒痒的，再来！','喵？你也来碰个鼻子。'],
    paw:['啪！跟你击个掌。','左爪，右爪，换你啦！','这次两只爪都给你！'],
    belly:['哈哈哈，好痒呀！','肚子里藏了一块饼干。','笑得小挎包都歪了！'],
    feet:['看我蹦高高！','再跳一下，就碰到云啦。'],
    bell:['叮铃！听见了吗？','这颗铃铛只唱给你听。']
  };
  function part(x,y){
    if(y<.53)return y>.30&&Math.abs(x-.55)<.154?'nose':'head';
    if(y>.832)return 'feet';
    if(y<.66&&Math.abs(x-.56)<.081)return 'bell';
    if(y<.729&&(x<.43||x>.64))return 'paw';
    return 'belly';
  }
  function react(which,x=.5){
    const time=now(),list=responses[which];
    repeats=(which===kind&&time-since<3.4)?(repeats+1)%list.length:0;
    kind=which;since=time;petDir=x<.5?-1:1;
    if(which==='head')petUntil=time+.85;
    if(voice.active)return wake();
    if(which==='bell')sound('bell');
    else if(which==='feet')sound('step');
    else roomSound.chirp(which);
    if(which==='head'||repeats===2)heart(true);
    caption(list[repeats]);wake();
  }
  function stroke(x){
    if(!down.stroked){
      down.stroked=true;kind='head';since=now();heart(true);
      if(!voice.active)caption('呼噜噜……再摸一会儿。');
    }
    if(!voice.active&&now()>down.next){roomSound.chirp('purr');down.next=now()+.82}
    petDir=x<.5?-1:1;petUntil=now()+.52;wake();
  }
  function point(e,r){return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]}
  room.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||down)return;
    const target=e.target.closest('[data-do=cat],.biscuit,#packet');
    if(!target)return;
    suppress=null;
    const kitten=visibleCat();if(!kitten)return;
    const cookie=target.dataset.do==='snacks';
    if(cookie)voice.close();
    wake();roomSound.resume();
    const rect=kitten.getBoundingClientRect(),[x,y]=point(e,rect);
    down={began:now(),id:e.pointerId,target,rect,cookie,px:e.clientX,py:e.clientY,x,y,aim:0,move:false,next:0,stroked:false};
    target.setPointerCapture(e.pointerId);
  });
  room.addEventListener('pointermove',e=>{
    if(!down||e.pointerId!==down.id)return;
    const [x,y]=point(e,down.rect);
    if(!down.move&&Math.hypot(e.clientX-down.px,e.clientY-down.py)<8)return;
    down.move=true;down.aim=Math.max(-1,Math.min(1,(x-.53)*3.3));
    if(!down.cookie){stroke(x);return}
    const biscuit=$('cookieFly');biscuit.hidden=false;
    biscuit.style.transform='translate3d('+e.clientX+'px,'+e.clientY+'px,0) rotate('+24*down.aim+'deg)';
    over=limit(1-Math.hypot(x-.55,y-.41)*2.26);
  });
  function end(e){
    if(!down||e.pointerId!==down.id)return;
    const p=down;down=null;over=0;$('cookieFly').hidden=true;
    if(e.type!=='pointerup')return;
    if(p.cookie&&!p.move)return;
    suppress={target:p.target,time:now()};
    if(p.cookie){
      const [x,y]=point(e,p.rect);
      if(Math.hypot(x-.55,y-.41)<.305){reset();feed()}
      else caption('把饼干送到我的嘴边吧。');
    }else if(!p.stroked)react(part(p.x,p.y),p.x);
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])room.addEventListener(name,end);
  room.addEventListener('click',e=>{
    const el=e.target.closest('[data-do=cat],.biscuit,#packet');
    if(!el)return;
    if(e.detail&&suppress?.target===el&&now()-suppress.time<.55){
      suppress=null;e.stopPropagation();e.preventDefault();return;
    }
    if(el.dataset.do==='cat'){react('head');e.stopPropagation()}
  },true);
  document.addEventListener('click',e=>{
    if(e.target.closest('#echoToggle,#voiceDock,[data-do=cat]'))return;
    if(e.detail&&suppress?.target===e.target.closest('[data-do]')&&now()-suppress.time<.55)return;
    if(e.target.closest('[data-do]'))reset();
  },true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&voice.active){e.preventDefault();reset()}});
  return {wake,reset};
}
