// 亮灯谱以门铃的第一声为第 12 级。图案、灯串、手写数字和音符共用这排时刻。
const fanLights=(()=>{
  const beats=[.61,1.18,1.46,1.72,1.96,2.18,2.39,2.58,2.76,2.93,3.09,3.25,4.12];
  const {ease,mix,limit}=catMotion,pi=Math.PI,tau=pi*2;
  const cocoa='#542439',cream='#fff3cc';
  const digits=[
    'M0 -31C-26 -31 -26 31 0 31S26 -31 0 -31',
    'M-13 -18Q-3 -21 3 -30V30',
    'M-18 -16 C-15 -37 19 -36 18 -14C17 3 -8 11 -17 29H19',
    'M-17 -22C-7 -38 20 -31 14 -13Q11 -3 -2 -2C26 -4 20 31 0 30Q-11 31 -18 22',
    'M13 30V-31L-20 11H22',
    'M16 -30H-14L-17 -3C6 -15 23 -2 17 18Q7 39 -17 25',
    'M14 -29C-16 -39 -31 27 -3 30C26 33 23 -11 -2 -7Q-11 -6 -17 2',
    'M-19 -30H19Q-6 1 -8 30',
    'M-1 -1C-26 -6 -19 -31 0 -31C22 -31 21 -5 -1 -1C-28 5 -22 31 1 31C24 31 26 4 -1 -1Z',
    'M-15 28C16 43 30 -29 3 -31C-23 -34 -25 9 -2 7Q9 7 16 -1'
  ].map(s=>new Path2D(s));
  const label=new Path2D('M-28 -18V14H-10M-3 -5L4 14L13 -5M24 13L24 14');
  const cat=new Path2D('M-137 -3Q-139 -22 -122 -39L-118 -81Q-116 -97 -102 -89L-63 -64Q0 -72 63 -64L102 -89Q116 -97 118 -81L122 -39Q139 -22 137 -3Q137 57 78 61H-78Q-137 57 -137 -3Z');
  const ear=new Path2D('M-112 -46L-109 -77Q-108 -81 -103 -77L-78 -61Z');
  const ribbon=new Path2D('M-123 46Q0 29 123 46L123 85Q0 68 -123 85Z');
  const flap=new Path2D('M-122 54L-164 62L-149 79L-159 100L-109 90L-109 73Z');
  const crown=new Path2D('M-31 -25L-12 -13L0 -34L12 -13L31 -25L24 0Q0 -4 -24 0Z');
  const glint=new Path2D('M0 -1Q.14 -.1 .8 0Q.14 .12 0 1Q-.13 .12 -.8 0Q-.14 -.1 0 -1Z');
  const heart=new Path2D('M0 -.42C-.79 -1.66 -1.8 -.15 0 .99C1.8 -.15 .79 -1.66 0 -.42');
  function grade(t){let n=0;while(n<12&&t>=beats[n+1])n++;return n}
  function fill(c,path,col,pen=0,ink=cocoa){
    c.fillStyle=col;c.fill(path);
    if(pen){c.strokeStyle=ink;c.lineWidth=pen;c.stroke(path)}
  }
  function dot(c,x,y,r,col,pen=0,ink=cocoa){
    c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=col;c.fill();
    if(pen){c.lineWidth=pen;c.strokeStyle=ink;c.stroke()}
  }
  function haze(c,x,y,r,col,alpha=1){
    c.save();c.globalAlpha*=alpha;
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,col);g.addColorStop(1,col+'00');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore();
  }
  function star(c,x,y,r,angle,col,p=glint){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(r,r);fill(c,p,col);c.restore();
  }
  function gradient(c,y0,y1,...colors){
    const g=c.createLinearGradient(0,y0,0,y1);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
  }
  function stroke(c,path,x,y,width,col){
    c.save();c.translate(x,y);c.lineWidth=width;c.strokeStyle=col;c.stroke(path);c.restore();
  }
  function number(c,n,f,final,skipTens=false){
    const nums=String(n).split('').map(Number),shift=nums.length===2?25:0;
    c.save();c.translate(31-shift,-11+f);
    nums.forEach((id,i)=>{
      if(skipTens&&!i)return;
      const glyph=digits[id],x=i*51;
      stroke(c,glyph,x,4,21,'#592033');stroke(c,glyph,x,3,16,final?'#ee8b34':'#d64e6c');
      stroke(c,glyph,x,0,14,final?'#ffde69':'#fff0d4');stroke(c,glyph,x-1,-2,7,final?'#fff5a8':'#fff8e1');
    });
    c.restore();
  }
  function badge(c,t,n,still){
    const win=n===12,age=t-beats[n],p=still?1:ease(age,0,n===12?.194:.108);
    const zoom=still?1:1+(win?.138:.023)*Math.sin(Math.min(pi*2,age*(win?12:25)))*Math.exp(-age*5)
      -.064*(ease(t,3.63,4.08)-ease(t,4.08,4.19));
    c.save();c.scale(zoom,zoom);
    c.translate(0,6);fill(c,cat,'#942f4c',5,'#452037');c.translate(0,-6);
    fill(c,cat,gradient(c,-85,64,'#fff7b1','#f79f51','#ffef91'),4);
    c.save();c.scale(.955,.91);
    fill(c,cat,gradient(c,-75,61,win?'#ed6759':'#fb8f9e',win?'#bb3d47':'#ae4360','#7b2747'),2.5,'#902d42');c.restore();
    for(const s of [-1,1]){
      c.save();c.scale(s,1);fill(c,ear,'#ffccc1',2,'#943849');c.restore();
    }
    const inset=new Path2D();inset.roundRect(-119,-53,238,95,46);
    fill(c,inset,gradient(c,-54,40,win?'#832e40':'#59213c',win?'#b63d41':'#862f51'),2.7,win?'#ffef8a':'#ffcda1');
    // 灯牌边的灯泡沿两边依次追亮。
    for(const s of [-1,1]){
      for(let i=0;i<6;i++){
        const a=-1.05+.385*i;
        const x=s*(75+52*Math.cos(a)),y=-5+51*Math.sin(a);
        const lit=win||!still&&((i+Math.floor(t*9))%6<2);
        if(lit)haze(c,x,y,12,'#ffe391',.72);
        dot(c,x,y,3.5,lit?'#fffacd':'#f6ad94',1.3,'#b05851');
      }
      star(c,s*95,-6,9,0,win?'#ffef8a':'#ffabb0');
      star(c,s*85,-18,3,0,cream);
    }
    const shift=n<10?0:n>10?21:p*21;
    stroke(c,label,-30-shift,-1,10,'#5a2238');stroke(c,label,-30-shift,-4,8,win?'#ffe884':'#ffb7b3');
    c.save();c.beginPath();c.rect(-27,-51,108,86);c.clip();
    if(n&&p<1)number(c,n-1,-87*p,false,n>10);
    if(n>10){
      const g=digits[1];
      stroke(c,g,6,-7,21,'#592033');stroke(c,g,6,-8,16,win?'#ee8b34':'#d64e6c');
      stroke(c,g,6,-11,14,win?'#ffde69':'#fff0d4');stroke(c,g,5,-13,7,win?'#fff5a8':'#fff8e1');
    }
    number(c,n,n?87*(1-p):0,win,n>10);
    c.restore();
    // 丝带略向上拱，文字沿边缘排布。
    for(const s of [1,-1]){
      c.save();c.scale(s,1);fill(c,flap,'#d64f5e',3);c.restore();
    }
    fill(c,ribbon,gradient(c,40,85,'#fff2b3','#ffd685','#ef9156'),3.3);
    c.textAlign='center';c.textBaseline='middle';
    c.font='900 21px "Yuanti SC","PingFang SC","Microsoft YaHei",sans-serif';c.fillStyle='#7c2933';
    Array.from('麦麦的粉丝灯牌').forEach((ch,i)=>{
      const x=(i-3)*24;c.save();c.translate(x,59+x*x*.00056);c.rotate(x*.00112);c.fillText(ch,0,0);c.restore();
    });
    for(const s of [-1,1])star(c,s*102,63,7,.22*s,'#b74342',heart);
    if(win){
      const q=still?1:1-(Math.cos(age*12)*Math.exp(-age*8));
      c.save();c.translate(0,-63);c.scale(q,q);
      fill(c,crown,gradient(c,-33,0,'#fffed2','#ffdd50','#ff9a35'),3);
      for(const s of [-1,0,1])dot(c,s*31,s?-25:-34,4,'#fff5a8',2);
      star(c,0,-14,6,0,'#e13f50',heart);c.restore();
    }
    c.restore();
  }
  function chain(c,t,n,still,font){
    const points=Array.from({length:20},(_,i)=>[(i-9.5)*17.6,108+14*(1-((i-9.5)/9.5)**2)]);
    const line=new Path2D();line.moveTo(...points[0]);for(const p of points)line.lineTo(...p);
    stroke(c,line,0,0,4,'#541f3191');stroke(c,line,0,0,1.5,'#efb278');
    for(let i=0;i<20;i++){
      const [x,y]=points[i],on=i<n,age=t-beats[i+1];
      const hit=on&&!still?1-ease(age,0,.31):0;
      if(on){
        haze(c,x,y,15+12*hit,'#ffbc52',.83);
        dot(c,x,y,5.1+hit*2.1,'#fff7a2',2,'#ffb352');
        dot(c,x-1,y-1,2.8,'#fffcea');
      }else dot(c,x,y,4.9,'#512f43',1.55,'#d7a096');
    }
    if(n<12&&!still){
      const f=limit((t-beats[n])/(beats[n+1]-beats[n]));
      const [x,y]=points[n],jump=4*f*(1-f);
      haze(c,x-(1-f)*17.6,y-jump*(n===11?29:9),19,'#ffcd68',.93);
      star(c,x-(1-f)*17.6,y-jump*(n===11?29:9),6+jump*5,0,'#fffee3');
    }
    c.fillStyle=cream;c.font='700 '+font+'px "PingFang SC",sans-serif';
    c.textAlign='left';c.fillText('Lv.0',-173,139);c.textAlign='right';c.fillText('满级 Lv.20',174,139);
  }
  function sparks(c,t,n){
    if(n<12)return;
    const age=t-beats[12];
    if(age<.66){
      c.save();c.globalAlpha*=1-ease(age,.01,.66);c.scale(1,.79);
      c.strokeStyle='#fff8ac';c.lineWidth=3;c.beginPath();c.arc(0,0,80+150*ease(age,0,.65),0,tau);c.stroke();c.restore();
    }
    for(let i=0;i<39;i++){
      const a=i*2.4,span=.81+.36*Math.sin(i*8),u=limit(age/span);
      if(u>=1)continue;
      const r=36+(203+56*Math.sin(i*14))*(1-(1-u)**3),x=r*Math.cos(a),y=.87*r*Math.sin(a)+u*u*79;
      const size=3+(i%5)*2;
      star(c,x,y,size*Math.sin(u*pi),.2*Math.cos(a)+age,['#ffb2be','#fffac3','#ffc74d'][i%3],i%4?glint:heart);
    }
  }
  function draw(c,t,n,still,top,hat){
    const w=c.canvas.width,h=c.canvas.height,unit=Math.min(w/408,Math.max(1,hat-top)/246);
    const y0=top+unit*106+Math.max(0,(hat-top-unit*246)*.5);
    c.clearRect(0,0,w,h);c.save();
    c.translate(w/2,y0);c.scale(unit,unit);c.lineCap='round';c.lineJoin='round';
    const show=still?1:ease(t,.61,.966),out=still?0:ease(t,5.16,5.64);
    const win=still?0:ease(t,4.11,4.26)-ease(t,4.26,4.92);
    c.globalAlpha=show*(1-out);
    haze(c,0,0,213,'#ff9359',.43+win*.53);
    if(!still){
      for(let i=0;i<22;i++){
        const x=(i%2?1:-1)*(38+151*Math.abs(Math.sin(i*18.7))),y=154*Math.cos(i*13.7);
        star(c,x,y,(3+i%6)*(.58+.42*Math.sin(i+t*5)),.16,'#fffada');
      }
      sparks(c,t,n);
    }
    c.translate(0,(1-show)*36-out*45);
    const scale=(.72+.28*show+.044*Math.sin(show*pi))*(1-out*.16);
    c.scale(scale,scale);chain(c,t,n,still,Math.max(15.5,2500/w));badge(c,t,n,still);
    c.restore();
  }
  return {grade,draw};
})();
