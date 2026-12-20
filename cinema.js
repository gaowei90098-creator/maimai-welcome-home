// 分文件版按场景取得图片，离线版使用相同的资源名和内嵌数据。
const artFiles=(()=>{
  const inline=/* PACK */{};
  const pending=new Map(),loaded=new Map(),retries=new Map();
  const hosts=['https://gcore.jsdelivr.net/gh/gaowei90098-creator/maimai-welcome-home@3897a61ddcf1b1b37c12f810a5e9dd82ad9cb402/','https://cdn.jsdelivr.net/gh/gaowei90098-creator/maimai-welcome-home@3897a61ddcf1b1b37c12f810a5e9dd82ad9cb402/'];
  const url=id=>{
    if(inline[id])return inline[id];
    const retry=retries.get(id)||0;
    return hosts[retry%hosts.length]+'art/'+id+'.webp'+(retry?'?try='+retry:'');
  };
  function load(id){
    if(pending.has(id))return pending.get(id);
    const img=new Image();img.decoding='async';img.crossOrigin='anonymous';
    const job=new Promise((ok,no)=>{
      let active=true;
      function fail(){
        if(!active)return;
        active=false;clearTimeout(timer);img.onload=img.onerror=null;
        pending.delete(id);retries.set(id,(retries.get(id)||0)+1);no(Error(id));
      }
      const timer=setTimeout(fail,25000);
      img.onerror=fail;
      img.onload=async()=>{
        try{await img.decode()}catch{}
        if(!active)return;
        if(!img.naturalWidth)return fail();
        active=false;clearTimeout(timer);loaded.set(id,img);
        if(retries.has(id))document.documentElement.style.setProperty('--'+id,'url("'+url(id)+'")');
        ok(img);
      };
      img.src=url(id);
    });
    pending.set(id,job);
    return job;
  }
  const all=names=>Promise.all(names.map(load));
  return {load,url,all,ready:id=>loaded.has(id),get:id=>loaded.get(id)};
})();

const showtime=(()=>{
  const $=id=>document.getElementById(id),stage=$('stage'),movie=$('movie'),sky=$('sky');
  const c=movie.getContext('2d'),s=sky.getContext('2d');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const cap=x=>Math.min(1,Math.max(0,x));
  function ease(t,a,b){const q=cap((t-a)/(b-a));return q*q*(3-2*q)}
  const shotList=[[6.24,.48,.45,1,'255,133,112'],[7.78,.30,.55,.57,'255,218,122'],[8.46,.61,.46,.69,'249,135,208'],[9.49,.465,.46,.96,'255,153,110']];
  let stop=null,lightweight=false;
  const lights=$('lights'),bulbs=lights.getContext('2d');
  function fit(canvas){
    const ratio=Math.min(devicePixelRatio||1,lightweight?1.15:1.8,1520/Math.max(1,canvas.clientHeight));
    const w=Math.round(canvas.clientWidth*ratio),h=Math.round(canvas.clientHeight*ratio);
    if(w&&h&&(canvas.width!==w||canvas.height!==h)){
      canvas.width=w;canvas.height=h;
    }
  }
  // 只在窗内的画布算轨迹。第一朵先升空，落下时才出现字幕。
  function burst(t,still){
    const w=sky.width,h=sky.height,r=Math.min(w*.405,h*.39);
    s.clearRect(0,0,w,h);
    s.save();s.lineCap='round';s.globalCompositeOperation='lighter';
    let flash=0;
    for(const [at,px,py,amp,color] of shotList){
      const age=t-at,x=px*w,y=py*h;
      if(age<-.56||age>2.17)continue;
      if(age<0){
        if(still)continue;
        s.globalAlpha=1;s.strokeStyle='#fff9ac';s.lineWidth=w*.006;
        const pos=y+(h-y)*(age/.56)**2;
        s.beginPath();s.moveTo(x,pos);s.lineTo(x,pos+.06*h);s.stroke();continue;
      }
      const u=still?.91:age,fade=1-ease(u,.94,2.17);
      flash=Math.max(flash,amp*fade*(still?.36:Math.exp(-u*1.3)));
      const spread=1-Math.exp(-u*2.6),size=amp*r;
      const glow=s.createRadialGradient(x,y,0,x,y,size);
      glow.addColorStop(0,'rgba(255,202,121,.9)');glow.addColorStop(.35,'rgba('+color+',.55)');glow.addColorStop(1,'rgba('+color+',0)');
      s.globalAlpha=fade*(.41+.50*Math.exp(-5*u));
      s.fillStyle=glow;s.fillRect(x-size,y-size,2*size,2*size);
      const count=lightweight?41:72;
      for(let i=0;i<count;i++){
        const angle=(i*2.399963+at),len=size*(.79+.20*Math.sin(i*3.97));
        const dx=len*Math.cos(angle),dy=len*(Math.sin(angle)-.085),gravity=size*.129;
        const headX=x+dx*spread,headY=y+dy*spread+gravity*u*u;
        const lag=Math.max(0,u-.82),tail=spread*Math.min(.97,.02+.43*lag)*(i%3===0?.28:1);
        const startX=x+dx*tail,startY=y+dy*tail+gravity*lag*lag;
        const midX=x+dx*(tail*.28+spread*.72),midY=y+dy*(tail*.28+spread*.72)+gravity*lag*u;
        const amount=fade*(.76+.21*Math.sin(i*4+u*10));
        s.strokeStyle='rgb('+color+')';s.globalAlpha=amount*.25;s.lineWidth=w*.009;
        s.beginPath();s.moveTo(startX,startY);s.quadraticCurveTo(midX,midY,headX,headY);s.stroke();
        s.lineWidth=w*(i%4?.0038:.0045);s.globalAlpha=amount*.83;
        if(i%4===0)s.strokeStyle='#ffe496';
        s.stroke();
        s.fillStyle='#fff5cc';s.globalAlpha=amount;
        s.beginPath();s.arc(headX,headY,w*.0039,0,Math.PI*2);s.fill();
      }
    }
    $('shine').style.opacity=flash.toFixed(2);
    s.restore();
  }
  function play(kind,images,events){
    const intro=kind==='intro',finale=kind==='finale',still=reduced.matches;
    const end=finale?13.04:intro?(still?4.8:maimaiFilm.end):still?1.75:4.56;
    let t=0,raf,previous=null,mark=-1,safe=0,hat=0,active=true,slow=0;
    const jobs=new Set();
    const once=(at,callback)=>{if(t>=at&&!jobs.has(at)){jobs.add(at);callback()}};
    function subtitle(text){
      if($('subtitle').textContent!==text)$('subtitle').textContent=text;
    }
    function size(){
      if(!finale){fit(movie);return}
      fit(sky);
      if(!$('meter').hidden){
        fit(lights);
        const gap=$('controls').getBoundingClientRect().bottom-stage.getBoundingClientRect().top;
        const ratio=lights.height/Math.max(1,lights.clientHeight);
        safe=Math.min(lights.height*.155,(gap+3)*ratio);
        hat=Math.min(lights.height*.43,($('watch').offsetTop+$('watch').offsetHeight*.02)*ratio);

      }
    }
    function pause(){previous=null}
    function escape(e){if(e.key==='Escape'){e.preventDefault();finish()}}
    function finish(){
      if(!active)return;
      active=false;stop=null;cancelAnimationFrame(raf);
      observer.disconnect();document.removeEventListener('visibilitychange',pause);
      document.removeEventListener('keydown',escape);
      if(finale)roomSound.scene('night');
      movie.width=movie.height=sky.width=sky.height=lights.width=lights.height=1;
      $('shine').style.opacity=0;
      $('room').inert=false;$('room').classList.remove('inFilm');
      stage.hidden=true;stage.className='';stage.style.opacity='';
      $('meter').hidden=true;subtitle('');events.done();
    }
    function finaleFrame(){
      roomSound.frame(t);
      if(!still&&t<.59){
        events.walk(t);
        once(.14,()=>roomSound.play('step'));once(.38,()=>roomSound.play('step'));
      }
      once(.42,()=>roomSound.play('bell'));
      once(.59,()=>{events.sit();fit(sky)});
      if(!still&&t>=.59)events.react(t);
      once(.61,()=>{stage.classList.add('dim');$('meter').hidden=false;size()});
      if(t>=.61&&t<5.64){
        const n=fanLights.grade(t);
        if(n!==mark){
          $('grade').textContent=n;roomSound.level(n);mark=n;
        }
        fanLights.draw(bulbs,t,n,still,safe,hat);
      }
      once(4.12,()=>roomSound.play('doorbell'));
      once(5.35,()=>stage.classList.remove('dim'));
      once(5.64,()=>{$('meter').hidden=true});
      if(t>5.6&&t<11.82){
        burst(t,still);
        for(const [at] of shotList)once(at,()=>roomSound.play('boom'));
      }
      
      subtitle(t<.28?'':t<3.17?'以前，是你来给我亮灯。':t<5.35?'麦麦，今天换我来。':t<7.48?'':t<9.5?'麦麦，12 级快乐！':t<9.93?'':'愿你像风一样自由，\n像晚霞一样灿烂。');
    }
    function frame(now){
      if(!active)return;
      if(document.hidden){previous=null;raf=requestAnimationFrame(frame);return}
      if(previous!==null){
        const gap=now-previous;t+=Math.min(.084,gap/1000);
        slow=gap>25?slow+1:Math.max(0,slow-1);
        if(!lightweight&&slow>9){lightweight=true;size()}
      }
      previous=now;
      if(t>=end){finish();return}
      if(finale)finaleFrame();
      else if(intro){
        const shot=still?(t<1.55?1.89:t<2.6?4.91:t<3.65?5.49:6.95):t;
        maimaiFilm.frame(c,images[0],images[1],shot,images[2]);
        if(still)once(2.6,()=>roomSound.play('doorbell'));
        if(!still){
          for(const [at,name] of maimaiFilm.music)once(at,()=>roomSound.play(name));
          if(t>7.94)stage.style.opacity=1-ease(t,7.94,end);
        }
      }else{
        meadowScene.film(c,images,t,still);once(2.4,()=>roomSound.play('cat'));
        subtitle(t>2.38?'哎呀，帽子！':'');
      }
      raf=requestAnimationFrame(frame);
    }
    stage.hidden=false;stage.className=kind;movie.hidden=finale;
    $('room').inert=true;$('room').classList.add('inFilm');
    if(finale)roomSound.scene('sky');
    else if(intro)roomSound.scene('home');
    const observer=new ResizeObserver(size);observer.observe($('game'));size();
    stop=finish;
    document.addEventListener('visibilitychange',pause);document.addEventListener('keydown',escape);
    raf=requestAnimationFrame(frame);
  }
  return {play,skip:()=>stop?.()};
})();

