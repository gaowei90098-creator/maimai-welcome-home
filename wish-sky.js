// 手绘烟花和封信共用夜景、烟花和相片画面。
const wishSky=(()=>{
'use strict';
const clamp=(x,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x));
const pi=Math.PI, tau=pi*2;
const ease=x=>1-(1-clamp(x))**3;
const rand=n=>{let x=Math.sin(n*23.8901+31.44)*65819.2847;return x-Math.floor(x)};
function seq(n,fn){return Array.from({length:n},(_,i)=>fn(i*tau/n,i))}
function loop(cx,cy,a,b,rot,n){
  return seq(n,t=>[cx+a*Math.cos(t)*Math.cos(rot)-b*Math.sin(t)*Math.sin(rot),cy+b*Math.sin(t)*Math.cos(rot)+a*Math.cos(t)*Math.sin(rot)]);
}
function shapes(style){
  if(style===0)return [
    loop(-46,-12,11,16,-.49,16),loop(-19,-36,13,18,-.21,18),
    loop(17,-36,13,18,.28,18),loop(45,-12,11,16,.5,16),
    seq(54,t=>[38*Math.cos(t)*(1+.33*Math.sin(t)),24+25*Math.sin(t)-6*Math.cos(4*t)])];
  if(style===1)return [seq(100,t=>[62*Math.sin(t)**3,4-3.85*(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))])];
  return [seq(140,t=>{const r=49+16*Math.cos(5*t)-3*Math.cos(10*t);return [r*Math.sin(t),-r*Math.cos(t)]}),loop(0,0,15,15,0,23)];
}
function softLight(color){
  const tile=document.createElement('canvas');tile.width=tile.height=96;
  const c=tile.getContext('2d'),g=c.createRadialGradient(48,48,0,48,48,48);
  for(const [p,a] of [[0,'ff'],[.13,'d3'],[.4,'6a'],[.7,'24'],[1,'00']])g.addColorStop(p,color+a);
  c.fillStyle=g;c.fillRect(0,0,96,96);return tile;
}
const lights=['#ff4c86','#ffad4c','#ffefe3','#8f7afa'].map(softLight);
function glow(c,x,y,r,color,a){
  c.globalAlpha=clamp(a);c.drawImage(lights[color],x-r,y-r,2*r,2*r);
}
function spark(c,x,y,r,a,color=0){
  glow(c,x,y,r*5.1,color,.63*a);
  c.fillStyle=color===1?'#ffebaa':'#ffeddf';c.globalAlpha=clamp(a);
  c.beginPath();c.arc(x,y,r,0,tau);c.fill();
}
function glint(c,x,y,r,a){
  glow(c,x,y,r*1.65,1,.37*a);c.globalAlpha=clamp(a);c.fillStyle='#fff5d9';
  c.beginPath();c.moveTo(x,y-r*1.3);
  for(let i=0;i<4;i++){let q=i*pi/2;c.quadraticCurveTo(x,y,x+r*Math.cos(q)*.78,y+r*Math.sin(q)*1.3)}
  c.fill();
}
function line(c,pts,color,alpha,width){
  c.strokeStyle=color;c.globalAlpha=clamp(alpha);c.lineWidth=width;
  c.beginPath();for(let j=0;j<pts.length;j++)c.lineTo(pts[j][0],pts[j][1]);c.stroke();
}
function garden(c,cx,cy,R,seed,u,count,tint,fall){
  if(u<=0)return;
  const spread=1-Math.exp(-u*3.2);
  for(let i=0;i<count;i++){
    const k=i+seed,theta=tau*(i+rand(k)*.8)/count,r=R*(.71+.32*rand(k+1));
    const dx=r*Math.sin(theta),dy=r*Math.cos(theta);
    const wind=6*rand(k+3)*u,drop=R*fall*u*u;
    const x=cx+dx*spread+wind,y=cy+dy*spread+drop;
    const a=.59+.37*Math.cos(9*u+k*3.76),shade=i%4===0?1:tint;
    const back=spread*(.34+.51*rand(k+2)),tx=cx+dx*back,ty=cy+dy*back+drop*.28;
    c.globalAlpha=.55*a;c.lineWidth=.82+rand(k+9)*.61;
    c.strokeStyle=['#ff94b8','#ffc35e','#ffefda','#ada1ff'][shade];
    c.beginPath();c.moveTo(tx,ty);c.quadraticCurveTo(cx+dx*((spread+back)/2),cy+dy*((spread+back)/2)+drop*.42,x,y);c.stroke();
    if(i%3===0)glint(c,x,y,rand(k)*2.4+1.6,a);
    else spark(c,x,y,.68+.94*rand(k+99),a,shade);
    if(i%2===0)spark(c,tx,ty,.69,a,shade);
  }
}
function paint(c,t,{room,cat,style=0,glyph=shapes(style),path=[],snapshot=false,hug=true}){
  const target=c.canvas,w=target.width,h=target.height;
  c.setTransform(w/480,0,0,h/840,0,0);
  c.drawImage(room,0,0,480,840);
  c.save();c.lineCap='round';c.lineJoin='round';
  c.globalCompositeOperation='lighter';
  c.beginPath();
  for(const [x,y] of [[100,69],[365,85],[370,158],[398,230],[417,214],[426,302],[333,306],[220,345],[116,294],[74,296],[65,225]])c.lineTo(x,y);
  c.clip();
  const cx=233,cy=193,aspect=w*840/(h*480);
  const u=clamp(t-.48,0,1.78),open=ease(u/.79),flash=Math.exp(-4.7*u)*(u>0);
  // 流光升空、两朵远景小烟花和主烟花分开计时。
  if(t<.5){
    const p=ease(t/.51);
    for(let k=0;k<34;k++){
      const f=Math.max(0,p-k*.012),x=cx+14*Math.sin(f*tau)*(1-f),y=330-(330-cy)*f;
      spark(c,x+Math.sin(k*1.61)*k*.08,y,2.4-k*.059,1-k/34,1);
    }
    glow(c,cx,330-(330-cy)*p,15,1,.68);
  }
  if(u>0){
    glow(c,cx,cy,150,0,.20+.27*flash);glow(c,cx,cy,66,2,.73*flash);
    glow(c,cx-96,cy+67,73,3,.19*open);
    garden(c,128,242,46,113,u-.28,37,1,.153);
    garden(c,337,147,36,77,u-.52,27,3,.15);
    garden(c,cx,cy,119,256,u,95,style===2?0:1,.070);
    // 绽开时的光迹，停下时留下清楚的轮廓。
    for(let k=0;k<glyph.length;k++){
      const color=style===2?1:0;
      const trail=glyph[k].map(([x,y],i)=>{
        const phase=rand(i+k*323),q=clamp(open*(.96+.04*phase)+.06*Math.sin(open*pi));
        const x1=cx+x*q/Math.max(.91,aspect)+Math.sin(i*3)*.47,y1=cy+(y-2)*q*Math.min(1,aspect/.91)+2*u*u+Math.cos(i*3)*.5;
        if(i%2===0 && open<.999)line(c,[[cx,cy],[x1,y1]],'#ff767e',.24*(1-open),1.2);
        return [x1,y1];
      });
      if(style>=0)trail.push(trail[0]);
      line(c,trail,color?'#ffc06c':'#ff4994',.23*open,6.1);
      line(c,trail,color?'#ffe9ac':'#ff9fbd',.82*open,1.3);
      trail.forEach(([x,y],j)=>{
        spark(c,x,y,1.14+rand(j+11)*.75,.71+.28*Math.cos(j*23+u*8),color);
        if(j%11===1)glint(c,x,y,4.2,.73);
      });
    }
    for(let i=0;i<103;i++){
      const a=i*2.4,r=64+rand(i+10)*67,x=cx+Math.cos(a)*r*open,y=cy+Math.sin(a)*r*.85*open+u*u*6;
      const lum=.54+.43*Math.sin(21*i+u*7);
      if(i%10===0)glint(c,x,y,3+rand(i)*4,lum);
      else spark(c,x,y,.6+rand(i+8),lum*.8,i%2);
    }
  }
  c.restore();
  c.save();
  // 帽沿和地板上的反光随烟花一起亮起。
  c.globalCompositeOperation='screen';
  glow(c,228,315,195,0,.10*open+.33*flash);
  glow(c,186,513,175,1,.12*open+.25*flash);
  glow(c,34,346,74,0,.08*open+.19*flash);
  c.restore();
  c.save();
  c.fillStyle='#78374761';c.beginPath();c.ellipse(214,607,127,19,0,0,tau);c.fill();
  const size=Math.min(346,308/aspect),x=215-size*.5,y=622-size*aspect;
  c.drawImage(cat,hug?0:cat.width/2,cat.height/2,cat.width/2,cat.height/2,x,y,size,size*aspect);
  c.globalCompositeOperation='screen';
  glow(c,226,y+40,121,0,.11*open+.4*flash);
  if(u>.67){
    const v=ease((u-.67)/1.05);
    glint(c,252+Math.sin(v*6)*8,265+(y-242)*v,4.6+3*v,.81*v);
  }
  c.restore();
  if(snapshot){
    const bg=c.createLinearGradient(0,625,0,840);
    bg.addColorStop(0,'#28162b00');bg.addColorStop(1,'#1c0e21ed');c.fillStyle=bg;c.fillRect(0,625,480,215);
    c.textAlign='center';c.fillStyle='#ffbfcb';c.font='bold 17px "PingFang SC",sans-serif';
    c.fillText('麦麦  ·  粉丝团 Lv.12 纪念',240,710);
    c.fillStyle='#fff1d8';c.font='bold 24px "Yuanti SC","PingFang SC",sans-serif';c.fillText('愿你像风一样自由，',240,753);c.fillText('像晚霞一样灿烂。',240,790);
  }else if(path.length){
    c.save();c.lineCap='round';c.lineJoin='round';
    line(c,path,'#ad2258',.43,8);line(c,path,'#ff9ec0',.92,5);line(c,path,'#fffcdb',1,2.1);
    c.globalCompositeOperation='lighter';
    for(let j=0;j<path.length;j+=6)spark(c,...path[j],2,.8,0);
    glint(c,...path.at(-1),10,1);c.restore();
  }
}
return {paint,shapes,clamp};
})();
