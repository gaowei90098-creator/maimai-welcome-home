// 镜头、门框和落脚点都用街景原画的坐标。离线版和影片导出共用同一套分镜。
const maimaiFilm = (() => {
  const W=1672,H=941,end=8.2;
  const clamp=q=>Math.min(1,Math.max(0,q));
  const portion=(t,a,b)=>clamp((t-a)/(b-a));
  const mix=(a,b,f)=>a+(b-a)*f;
  const ease=q=>q*q*(3-2*q);
  const cue=(t,a,b)=>ease(portion(t,a,b));
  const palette=['#ffb2b4','#ffe4c8','#ff94a7','#ffd79a'];
  const music=[
    [.32,'bell'],[.93,'step'],[1.23,'step'],[1.53,'step'],[1.83,'step'],[2.13,'step'],
    [2.43,'step'],[2.73,'step'],[3.03,'step'],[3.41,'step'],[3.74,'step'],[4.07,'step'],
    [4.4,'step'],[4.73,'step'],[5.38,'doorbell'],[5.65,'step'],[6.6,'lights'],[7.65,'heart']
  ];
  function glow(c,x,y,r,a){
    if(a<=0)return;
    c.save();c.globalAlpha*=a;
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'#fffbcc');g.addColorStop(.42,'#ffdf84a0');g.addColorStop(1,'#ffd08500');
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore();
  }
  // 风里的花瓣有远近两层，分别按自己的速度旋转落下。
  function breeze(c,t,near){
    c.save();
    for(let i=0;i<(near?8:14);i++){
      const seed=i*33.12+(near?913:291);
      const x=((seed*11+t*((near?274:111)+i%5*17))%1912)-120;
      const y=(seed*17+t*(near?91:62))%1210-130+57*Math.sin(t*1.63+seed);
      const r=(near?11:4)+i%4;
      c.save();c.translate(x,y);c.rotate(seed+t*1.8+Math.sin(t*2.64+seed));
      c.scale(r,r*(.65+.42*Math.sin(seed+t*4.4)));
      c.fillStyle=palette[i%4];c.strokeStyle='#a4435260';c.lineWidth=.09;
      c.beginPath();c.moveTo(-1,0);c.bezierCurveTo(-.6,-.93,.8,-1.05,1.04,-.18);
      c.lineTo(.68,-.04);c.lineTo(1,.15);c.quadraticCurveTo(.06,.98,-1,0);c.fill();c.stroke();c.restore();
    }
    c.restore();
  }
  function surprise(c,t){
    const flash=cue(t,5.32,5.44)*(1-cue(t,5.97,6.34));
    if(!flash)return;
    glow(c,838,476,64,flash*.92);
    c.save();c.globalAlpha=flash;
    c.lineCap='round';c.strokeStyle='#733e28';c.lineWidth=7;
    for(let i=0;i<5;i++){
      const a=Math.PI*(1.05+i*.223);
      const dx=Math.cos(a),dy=Math.sin(a),f=5*Math.sin(13*t);
      c.beginPath();c.moveTo(838+dx*22,479+dy*22);
      c.lineTo(838+dx*(31+f),479+dy*(31+f));
      c.stroke();c.save();c.strokeStyle='#fff196';c.lineWidth=4;c.stroke();c.restore();
    }
    c.restore();
  }
  function bell(c,t){
    const down=cue(t,5.28,5.38)*(1-cue(t,5.42,5.59));
    c.save();c.translate(929,574);c.lineWidth=1.8;c.strokeStyle='#573126';
    c.fillStyle='#ffdfad';c.beginPath();c.roundRect(-9,-15,18,30,4);c.fill();c.stroke();
    c.fillStyle=down>.5?'#fff8ab':'#ff8993';c.beginPath();
    c.arc(0,1,6-down*2,0,Math.PI*2);c.fill();c.stroke();c.restore();
    glow(c,929,574,20,down);
  }
  function door(c,house,t){
    const q=cue(t,6.13,7.14);
    if(q===0)return;
    // 合页在右侧，门扇往里推，各竖条按透视缩短。
    const x=774,y=418,w=129,h=240;
    const angle=q*1.535;
    c.save();c.fillStyle='#fff7ce';c.fillRect(x,y,w,h);
    const edge=s=>x+w-s*w*Math.cos(angle)/(1+s*Math.sin(angle)*.29);
    const inset=s=>h*.5*(1-1/(1+s*Math.sin(angle)*.29));
    const a=edge(1), d=inset(1);
    c.fillStyle='#ac6244';c.beginPath();
    c.moveTo(x+w,y);c.lineTo(a-3,y+d);c.lineTo(a-3,y+h-d);c.lineTo(x+w,y+h);c.fill();
    for(let i=0;i<9;i++){
      const u=i/9,v=(i+1)/9,offset=inset(u);
      c.drawImage(house,x+w-v*w,y,w/9,h,edge(v),y+offset,edge(u)-edge(v)+.6,h-2*offset);
    }
    c.globalAlpha=.46*q;c.fillStyle='#fff69c';
    c.beginPath();c.moveTo(x,y+h);c.lineTo(a-3,y+h);
    c.lineTo(a+120*q,H);c.lineTo(x-210*q,H);c.fill();c.restore();
    glow(c,(x+a)/2,y+132,55+148*q,q*.88);
  }
  // 角色按脚底锚点逐格换姿势。腾空时影子仍然落在地上。
  const soles=[[264,475],[261,476],[255,437],[265,485],[251,484],[246,483]];
  function cat(c,sheet,frame,x,floor,height,lift,roll,alpha=1){
    const [ax,ay]=soles[frame],scale=height/(ay-15);
    c.save();c.translate(x,floor);c.globalAlpha=alpha;
    c.fillStyle='rgba(100,43,78,.24)';c.beginPath();
    c.ellipse(height*.105,1,Math.max(.21,.375-lift/height*.28)*height,height*.061,-.06,0,Math.PI*2);c.fill();
    c.translate(0,-lift);c.rotate(roll);c.scale(scale,scale);
    c.drawImage(sheet,frame%3*512,Math.floor(frame/3)*512,512,512,-ax,-ay,512,512);
    c.restore();
  }
  function walk(c,sheet,t,vw,steps){
    const start=836-vw/2-100;
    if(t<2.95){
      const q=portion(t,.33,2.95),dist=858-start;
      const x=start+dist*(q+.235*q*q-.235*q*q*q);
      catMotion.draw(c,sheet,{x,y:876-10*q,size:196-8*q,t,phase:(x-start)/167,
        energy:cue(t,.33,.69)*(1-cue(t,2.71,2.95)),load:.28*cue(t,2.79,2.95)});
    }else if(t<3.35){
      const q=portion(t,2.95,3.35);
      catMotion.draw(c,sheet,{x:858-26*ease(q),y:866,size:188,t,energy:.36*Math.sin(Math.PI*q),
        phase:(858-start)/167+q*.39,back:q>.38,jump:.134*Math.sin(q*Math.PI),load:.28*(1-ease(q))});
    }else if(t<4.73){
      const step=4*portion(t,3.35,4.73),beat=step%1;
      const q=(Math.floor(step)+.42*beat+.58*ease(beat))/4;
      catMotion.draw(c,sheet,{x:832+22*q+4*Math.sin(step*Math.PI),y:866-198*q,size:188-45*q,
        back:true,t,phase:step*.5,energy:cue(t,3.35,3.55)*(1-cue(t,4.52,4.73)),jump:.19*Math.sin(beat*Math.PI)});
    }else if(t<6.57){
      const peek=cue(t,4.73,4.84)*(1-cue(t,5.01,5.12));
      const crouch=cue(t,5.06,5.22)*(1-cue(t,5.22,5.32));
      const leap=cue(t,5.22,5.38)*(1-cue(t,5.41,5.65));
      const land=cue(t,5.56,5.65)*(1-cue(t,5.65,5.82));
      const reaching=peek>.3 || (t>=5.27&&t<5.6);
      cat(c,sheet,reaching?5:4,854+29*cue(t,5.21,5.39),668,143-12*crouch-6*land,peek*3+leap*19,.06*peek+.035*leap-.07*crouch);
    }else if(t<7.65){
      const q=portion(t,6.57,7.65);
      catMotion.draw(c,sheet,{x:883-51*cue(q,0,.66),y:668-38*q,size:143-49*q,phase:q*2,t,
        back:true,energy:cue(q,0,.2),alpha:1-cue(q,.5,.95),jump:.19*Math.abs(Math.sin(q*Math.PI*4))});
    }
  }
  function word(c,str,x,y,size,angle,color,scale){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);
    c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
    c.font='900 '+size+'px "Yuanti SC","PingFang SC","Microsoft YaHei","STHeiti","Heiti SC",sans-serif';
    c.strokeStyle='#fff6df';c.lineWidth=size*.31;c.strokeText(str,0,size*.025);
    c.strokeStyle='#54302a';c.lineWidth=size*.20;c.strokeText(str,0,size*.048);
    c.lineWidth=size*.16;c.strokeText(str,0,0);
    c.fillStyle=color;c.fillText(str,0,0);
    c.restore();
  }
  function title(c,w,h,t){
    if(t>3.32)return;
    const letters=Array.from('麦麦，欢迎回家！');
    const sz=Math.min(w*.099,h*.085);
    const offsets=[-3.18,-2.08,-1.34,-.61,.4,1.42,2.46,3.23];
    const out=cue(t,2.6,3.32);
    c.save();c.globalAlpha=1-out;
    letters.forEach((ch,i)=>{
      const time=t-(.14+.068*i);
      if(time<=0)return;
      const zoom=1-(Math.cos(time*13)*Math.exp(-time*7));
      word(c,ch,w*.5+offsets[i]*sz,h*.205+sz*(.031*offsets[i]**2-.64*out),
        sz,(i%2?1:-1)*.042+offsets[i]*.045,i<=2?'#ffacc0':'#ffe578',zoom);
    });
    c.restore();
  }
  function frame(c,house,sheet,t,steps=sheet){
    const w=c.canvas.width,h=c.canvas.height;
    const base=Math.max(w/W,h/H),wide=w/base,tall=h/base;
    const approach=cue(t,3.35,5.33),inside=cue(t,6.89,7.99);
    const z=base*(1+.045*cue(t,0,3)+approach*Math.min(1.38,.73*wide/tall)+inside*2.55);
    const ground=911-198*cue(t,3.4,4.73)-105*inside;
    const targetY=Math.max(ground-h/(2*z),mix(463,555,approach));
    const cx=mix(836,842,inside);
    const cy=Math.max(h/(2*z),Math.min(H-h/(2*z),targetY));
    c.save();c.translate(w*.5,h*.5);c.scale(z,z);c.translate(-cx,-cy);
    c.drawImage(house,0,0,W,H);
    glow(c,737,453,48,.32+.11*Math.sin(t*2.5));
    breeze(c,t,false);bell(c,t);door(c,house,t);
    walk(c,sheet,t,wide,steps);surprise(c,t);
    if(t>5.37 && t<6.52){
      const a=cue(t,5.37,5.53),b=cue(t,5.8,5.96),out=cue(t,6.14,6.52);
      c.save();c.globalAlpha=1-out;
      word(c,'叮',907,487-14*a-15*out,27,-.18,'#ffb6bb',a);
      if(b)word(c,'咚',941,479-19*b-15*out,32,.14,'#ffe472',b);
      c.restore();
    }
    breeze(c,t,true);c.restore();
    title(c,w,h,t);
    const wash=cue(t,7.04,7.91);
    if(wash){c.save();c.globalAlpha=wash;c.fillStyle='#fff7d9';c.fillRect(0,0,w,h);c.restore()}
  }
  return {frame,end,music,cat,breeze};
})();


