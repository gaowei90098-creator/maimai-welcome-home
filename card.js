const wish='愿你像风一样自由，像晚霞一样灿烂。';
const titles={1:'去吹风',2:'抱小熊',3:'看烟花'};
function makeLetter(memory){
  const first=memory.first;
  let aside;
  if(first==='snacks')aside='一进门就让你找到饼干了。好吧，碎掉的那块不算。';
  else if(first==='album')aside='相册刚翻开，你就挑中了这一张。那就把这一刻好好收起来吧。';
  else if(first==='bear')aside='听小熊说，今天它先替我抱到你了。';
  else if(first==='gift')aside=memory.ate?'先拆礼物，再吃饼干。麦麦，嘴角还沾着一点呢。':'我猜对了，你先拆了礼物。桌上的饼干也给你留着。';
  else if(first==='tv')aside=memory.tv?'电视一开，怎么主播和观众都叫麦麦呀？':'我在电视里藏了个小节目。哪天想看了，记得转到 12 频道。';
  else if(first==='chime')aside='你进门碰响的那阵风铃，刚好给晚霞伴了奏。';
  else if(first==='calendar')aside='你留在纸上的那枚小爪印，今天算是亲笔签名啦。';
  else aside='窗边这个位置刚好能看见整片天空，我给你留着。';
  return ['麦麦，12 级快乐！',aside,
    memory.opened?'平时在直播间，总是先看见你那顶小小的煎饺帽。今天把头像框推开，给你装进一整片晚霞。':
      '平时在直播间，总是先看见你那顶小小的煎饺帽。今天，想把这一整片晚霞都装进你的相册。',
    memory.photo===2?'原来你想在窗边抱抱小熊。那就坐一会儿，等晚霞慢慢落下来。':'风有点大。扶好帽子，想往哪儿跑就往哪儿跑吧。',
    '谢谢你来陪我。这一次，换我给你亮灯。',wish];
}
// 将正面插画和背面手信分别排成两张可以单独留存的照片。
const keepsake = (() => {

  async function render(back,memory,photo){
    const letter=makeLetter(memory);
    const art=await artFiles.load('memories');
    const page=document.createElement('canvas');
    page.width=1080;page.height=1536;
    const c=page.getContext('2d');
    const ink='#482731', rose='#aa3c5a', paper='#fffae9';
    const font='"Yuanti SC","PingFang SC","Microsoft YaHei",sans-serif';
    function box(x,y,w,h,r,fill,border=ink,lw=6){
      c.beginPath();c.roundRect(x,y,w,h,r);
      if(fill){c.fillStyle=fill;c.fill()}
      if(border){c.strokeStyle=border;c.lineWidth=lw;c.stroke()}
    }
    function title(str,y,size,color=ink,weight=800){
      c.textAlign='center';c.font=weight+' '+size+'px '+font;
      c.fillStyle=color;c.fillText(str,540,y,916);
    }
    function paw(x,y,r){
      c.save();c.translate(x,y);c.rotate(x<540?-.25:.25);c.scale(r/50,r/50);c.fillStyle=rose;
      for(const [px,py,rx,ry] of [[-37,-8,10,14],[-13,-29,11,15],[13,-29,11,15],[37,-8,10,14],[0,9,25,20]]){
        c.beginPath();c.ellipse(px,py,rx,ry,px/85,0,Math.PI*2);c.fill();
      }
      c.restore();
    }
    c.fillStyle='#ffb1bd';c.fillRect(0,0,1080,1536);
    c.fillStyle='#fff3c64f';
    for(let x=0;x<1100;x+=44)for(let y=0;y<1550;y+=44){
      c.beginPath();c.arc(x,y,6,0,Math.PI*2);c.fill();
    }
    box(41,52,998,1442,61,ink);
    box(41,40,998,1442,61,paper);
    c.setLineDash([11,12]);box(63,62,954,1398,46,null,'#e4a98b',3);c.setLineDash([]);
    box(295,90,490,83,42,ink);
    title('抖音粉丝团   ·   Lv.12',147,42,'#ffdbe4');
    paw(224,137,34);paw(856,137,34);
    if(!back){
      c.save();box(100,217,880,880,34,null,null);c.clip();
      const half=art.naturalWidth/2,hh=art.naturalHeight/2;
      c.drawImage(art,(photo%2)*half+3,Math.floor(photo/2)*hh+3,half-6,hh-6,100,217,880,880);
      c.restore();box(100,217,880,880,34,null);
      c.save();c.translate(880,230);c.rotate(.22);c.fillStyle=ink;
      for(const sign of [-1,1]){c.beginPath();c.moveTo(0,0);c.bezierCurveTo(95*sign,-80,95*sign,80,0,0);c.fill()}
      c.beginPath();c.arc(0,0,15,0,Math.PI*2);c.fillStyle='#ffa8bb';c.fill();c.restore();
      if(memory.stamp){
        c.save();c.translate(875,1045);c.rotate(.24);c.fillStyle='#ffefe2';c.strokeStyle=rose;c.lineWidth=6;
        c.beginPath();c.arc(0,0,77,0,Math.PI*2);c.fill();c.stroke();
        c.fillStyle=rose;
        for(const [x,y,rx,ry] of [[-37,-8,10,14],[-13,-29,11,15],[13,-29,11,15],[37,-8,10,14],[0,6,25,20]]){
          c.beginPath();c.ellipse(x,y,rx,ry,x/85,0,Math.PI*2);c.fill()
        }
        c.font='bold 20px '+font;c.textAlign='center';c.fillText('麦麦签收',0,51);c.restore();
      }
      title('麦麦，12 级快乐！',1221,83);
      title('愿你像风一样自由，像晚霞一样灿烂。',1330,45,rose);
      title('麦麦的相册    /    '+titles[photo],1410,32,'#94665d');
    }else{
      title('给麦麦的一封信',304,67);
      c.textAlign='left';c.font='500 41px '+font;
      let y=405;
      for(const p of letter){
        c.fillStyle=p===wish?rose:ink;
        let row='';
        if(p===wish){
          c.font='bold 46px '+font;
          c.fillText('愿你像风一样自由，',122,y);c.fillText('像晚霞一样灿烂。',122,y+68);continue;
        }
        for(const ch of p){
          if(row&&c.measureText(row+ch).width>811&&!/[，。！？：]/.test(ch)){
            c.fillText(row,122,y);y+=60;row='';
          }
          row+=ch;
        }
        c.fillText(row,122,y);y+=90;
      }
      paw(902,1384,40);paw(837,1340,28);
    }
    return page;
  }
  const cache=new Map();
  const encode=page=>new Promise((ok,no)=>{
    let complete=false;
    const finish=blob=>{
      if(complete)return;
      complete=true;clearTimeout(timer);
      try{
        const url=blob?URL.createObjectURL(blob):page.toDataURL('image/png');
        if(!url||url==='data:,')throw Error('保存图片失败');
        ok(url);
      }catch(error){no(error)}
      finally{page.width=page.height=1}
    };
    // 个别内置浏览器会无限延后空闲回调，保留画布直到其中一条路径完成。
    const timer=setTimeout(()=>finish(null),1800);
    try{page.toBlob(finish,'image/png')}catch{finish(null)}
  });
  async function image(side,memory,photo){
    const key=JSON.stringify([side,memory.first,memory.opened,memory.stamp,memory.ate,memory.tv,memory.photo,photo]);
    if(cache.has(key))return cache.get(key);
    const create=async()=>{
      if(side!=='long')return encode(await render(side==='back',memory,photo));
      const tall=document.createElement('canvas');
      tall.width=1080;tall.height=3072;
      const c=tall.getContext('2d');
      for(const y of [0,1536]){
        const part=await render(y>0,memory,photo);
        c.drawImage(part,0,y);part.width=part.height=1;
        await new Promise(r=>setTimeout(r,0));
      }
      return encode(tall);
    };
    const job=create().catch(error=>{cache.delete(key);throw error});
    cache.set(key,job);
    if(cache.size>5){
      const oldest=cache.keys().next().value;
      cache.get(oldest).then(url=>URL.revokeObjectURL(url)).catch(()=>{});
      cache.delete(oldest);
    }
    return job;
  }
  return {image};
})();


