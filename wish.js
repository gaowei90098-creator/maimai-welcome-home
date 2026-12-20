// 两个入口共用同一个本地信匣。每封信单独存，草稿、信和故事进度互不覆盖。
const wishBox=(()=>{
  'use strict';
  const key='maimai.wish.1.',draftKey=key+'draft',posted=key+'letter.';
  const preview=new URLSearchParams(location.search).get('preview')==='1';
  const box=document.createElement('dialog');
  box.id='wishBox';box.setAttribute('aria-labelledby','wishTitle');
  document.body.appendChild(box);
  const $=q=>box.querySelector(q);
  const icon=name=>`<svg aria-hidden="true"><use href="#${name}"/></svg>`;
  const marks=['猫爪','爱心','小花'];
  const symbol=i=>i===2?'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" stroke="none" d="M8 7a4 4 0 1 1 8 0c6-2 9 6 3 8 3 6-4 10-7 5-4 5-10 1-7-5-6-2-3-10 3-8Z"/><circle cx="12" cy="12.7" r="2.8" fill="#fff4b2" stroke="none"/></svg>':icon(i?'heart':'paw');
  const seal=i=>`<span class="wishSeal tone${i}" aria-hidden="true">${symbol(i)}</span>`;
  const action=(op,label,css='')=>`<button type="button" class="${css}" data-wish="${op}">${label}</button>`;
  const closeBtn=`<button type="button" class="wishX" data-wish="close" aria-label="关闭许愿信">${icon('icon-close')}</button>`;
  const line=(a,b='')=>`<div class="wishRow">${a}${b}</div>`;
  const two=n=>String(n).padStart(2,'0');
  const date=(t,time=false)=>{
    const d=new Date(t);
    return `${d.getFullYear()}.${two(d.getMonth()+1)}.${two(d.getDate())}`+(time?` · ${two(d.getHours())}:${two(d.getMinutes())}`:'');
  };
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let lastFrame=null;
  let options,pictures,view,selected,raf,observer,revision=0,local=false;
  let draft={body:'',stamp:0},draftLocal=false;
  const letters=new Map(),temporary=new Map();
  const copyMatches=(a,b)=>a&&b&&a.body===b.body&&a.stamp===b.stamp&&a.edit===b.edit;
  const waiting=()=>Array.from(letters).filter(([,entry])=>entry.pending)
    .sort((a,b)=>b[1].when-a[1].when)[0]?.[0];
  function hasPending(){fetchSaved();return !!waiting()}
  function removeDraft(source){
    if(preview)return;
    try{
      if(copyMatches(JSON.parse(localStorage.getItem(draftKey)),source))localStorage.removeItem(draftKey);
    }catch{}
  }
  const valid=v=>v && typeof v.body==='string' && v.body.length<=300 && [0,1,2].includes(v.stamp);
  function fetchSaved(){
    if(preview)return;
    try{
      const saved=new Map();
      for(let i=0;i<localStorage.length;i++){
        const k=localStorage.key(i);
        if(!k?.startsWith(posted))continue;
        try{
          const v=JSON.parse(localStorage.getItem(k));
          if(valid(v)&&v.body.trim()&&Number.isFinite(v.when))saved.set(k,v);
        }catch{}
      }
      for(const id of letters.keys())if(!temporary.has(id))letters.delete(id);
      for(const [id,v] of saved)letters.set(id,v);
      let cached;
      try{cached=JSON.parse(localStorage.getItem(draftKey))}catch{}
      // 临时信引用写入失败前的草稿。仅隐藏这一份，刷新后仍可用草稿恢复。
      if([...temporary.values()].some(v=>copyMatches(cached,v)))cached=null;
      if(draftLocal||!draft.body)draft=valid(cached)?cached:{body:'',stamp:0};
      draftLocal=valid(cached)&&draft.body===cached.body&&draft.stamp===cached.stamp;
      local=!draft.body||draftLocal;
    }catch{local=false}
  }
  function persist(k,item){
    if(preview)return false;
    try{
      if(item)localStorage.setItem(k,JSON.stringify(item));else localStorage.removeItem(k);
      local=true;return true;
    }catch{local=false;return false}
  }
  function editDraft(){
    draft={edit:Date.now(),body:$('#wishText').value,stamp:Number($('input:checked').value)};
    draftLocal=persist(draftKey,draft.body?draft:null);
    status();
  }
  function status(){
    $('#wishCount').textContent=draft.body.length+' / 300';
    const empty=!draft.body.trim();
    $('[data-wish=seal]').disabled=empty;
    $('#wishPrivacy').textContent=preview?'预览模式 · 关闭或刷新页面后不会保留。'
      :!local?'浏览器无法保存，封信后请下载信纸。'
      :empty?'只保存在当前浏览器，不会寄给别人。':'草稿已存到当前浏览器，不会寄给别人。';
  }
  // 手机软键盘弹起后只使用可见区域，让信纸和按钮可以滚动。
  function fit(){
    const vv=window.visualViewport;
    const h=vv?.height||innerHeight;
    box.style.setProperty('--wh',h+'px');
    box.style.setProperty('--wy',(vv?.offsetTop||0)+'px');
    box.classList.toggle('wishShort',h<515);
  }
  function visibility(){
    lastFrame=null;
    box.classList.toggle('wishPaused',document.hidden);
  }
  function clock(token,step){
    lastFrame=null;
    let elapsed=0;
    function frame(now){
      if(token!==revision)return;
      if(!document.hidden){
        if(lastFrame!==null)elapsed+=(now-lastFrame)/1000;
        lastFrame=now;
        if(!step(elapsed))return;
      }
      raf=requestAnimationFrame(frame);
    }
    raf=requestAnimationFrame(frame);
  }
  function stop(){
    revision++;cancelAnimationFrame(raf);
    observer?.disconnect();observer=null;
  }
  function close(){
    stop();box.close();box.replaceChildren();
    window.visualViewport?.removeEventListener('resize',fit);
    window.visualViewport?.removeEventListener('scroll',fit);
    window.removeEventListener('resize',fit);
    document.removeEventListener('visibilitychange',visibility);
    options.onClose?.();
  }
  function render(mode,html){
    stop();view=mode;
    box.dataset.screen=mode;
    box.innerHTML=html;
    if(!box.open)box.showModal();
    fit();
    $('#wishTitle')?.focus({preventScroll:true});
    box.scrollTop=0;
    return revision;
  }
  function panel(content,mode){
    return render(mode,`<div class="wishCard">${closeBtn}<div class="wishInside">${content}</div></div>`);
  }
  const heading=s=>`<h2 tabindex="-1" id="wishTitle">${s}</h2>`;
  function top(t){
    return `<div class="wishTop"><div><div class="wishBrand">${icon('mail')} 麦麦的心愿邮局</div>
      ${heading('给未来的麦麦')}</div><div class="wishPost" aria-hidden="true"><i></i><b>Lv.12</b></div></div>
      <div class="wishMeta"><time>${date(t)}</time><span></span>${icon('paw')}</div>`;
  }
  function compose(){
    const stamps=marks.map((label,i)=>`<label><input type="radio" name="postMark" aria-label="${label}封贴" value="${i}" ${draft.stamp===i?'checked':''}>${seal(i)}</label>`).join('');
    panel(top(Date.now())+`
      <textarea id="wishText" rows="5" maxlength="300" aria-label="给未来的麦麦写一封许愿信" aria-describedby="wishPrivacy" autocapitalize="sentences" autocomplete="off" spellcheck="false" placeholder="等你拆开这封信的时候，&#10;我希望……"></textarea>
      <div class="wishEnd"><span id="wishCount"></span><b>今天的麦麦</b></div>
      <div class="wishChoices"><span>选一枚封贴<small>它会变成烟花</small></span><div role="radiogroup" aria-label="信封的封贴">${stamps}</div></div>
      ${options.study?'<div class="wishTip studyTip">信里放的是封贴烟花，手绘图可用「拍下来」保存。</div>':''}
      ${line(action('inbox',icon('mail')+' 信匣'+(letters.size?' · '+letters.size:''),'wishBoxBtn'),action('seal','封信许愿','wishGo'))}
      <div id="wishPrivacy" class="wishTip" role="status"></div>`,'compose');
    $('#wishText').value=draft.body;
    $('#wishText').oninput=editDraft;
    box.querySelectorAll('input').forEach(el=>el.onchange=()=>{editDraft();roomSound.play('tick')});
    status();
  }
  function inbox(){
    const items=Array.from(letters).sort((a,b)=>b[1].when-a[1].when);
    const links=items.map(([id,v],i)=>action('item',seal(v.stamp)+`<span>${marks[v.stamp]}封贴 · 第 ${items.length-i} 封<small>${date(v.when,true)}${temporary.has(id)?' · 临时':''}${v.pending?' · 待放烟花':''}</small></span><em>拆信</em>`,'wishItem')).join('');
    panel(`<div class="wishBrand">${icon('mail')} 麦麦的心愿邮局</div>${heading('我的信匣')}
      ${items.length?`<div class="wishStack">${links}</div>`:
        `<div class="wishEmpty">${seal(draft.stamp)}<p>这里给你的第一封信留了位置。</p></div>`}
      ${line(action('write',draft.body?'继续写信':'写一封信','wishGo'))}
      <div class="wishTip">${preview?'预览中的信只在本次打开时可见。':'换设备或清除浏览器数据后，信件可能丢失。'}</div>`,'inbox');
    box.querySelectorAll('.wishItem').forEach((button,i)=>button.onclick=()=>{
      selected=items[i][0];roomSound.play('page');read();
    });
  }
  function send(){
    if(view!=='compose'||!draft.body.trim())return;
    const when=Date.now();
    selected=posted+when+'.'+Math.random().toString(36).slice(2);
    const entry={body:draft.body.trim(),stamp:draft.stamp,when,
      pending:!!options.dayOnly,hug:options.dayOnly?null:options.hug!==false};
    letters.set(selected,entry);
    if(!persist(selected,entry))temporary.set(selected,draft);
    else removeDraft(draft);
    draft={body:'',stamp:0};draftLocal=false;
    roomSound.play('page');
    if(options.dayOnly)desk(entry);else celebrate();
  }
  function retry(){
    if(!temporary.has(selected))return;
    if(!persist(selected,letters.get(selected))){
      $('[role=status]').textContent='保存仍然失败，请先下载信纸，别刷新页面。';return;
    }
    removeDraft(temporary.get(selected));
    temporary.delete(selected);read();
  }
  function recovery(){
    return line(preview?'':action('retry','重试保存'),action('print','保存信纸','wishGo'));
  }
  const warning=()=>preview?'预览中的信仅在本页保留。':'这封信还没存入信匣，刷新前请先保存。';
  function desk(entry){
    const brief=temporary.has(selected);
    const token=panel(`
      <div class="wishBrand">${icon('mail')} 麦麦的心愿邮局</div>
      <section class="wishTabletop wishSending">${envelope(entry.stamp)}</section>
      <div class="wishReceipt">
        ${heading(brief?'信还在桌上':'信收好啦！')}
        <div role="status">${brief?warning():'十二级亮灯后，再放这朵'+marks[entry.stamp]+'烟花吧。'}</div>
        ${brief?recovery():''}
        ${line(action('inbox','我的信匣',brief?'wishLink':''),action('read','拆开看看',brief?'wishLink':'wishGo'))}
      </div>`,'desk');
    if(!reduced.matches)clock(token,elapsed=>{
      if(elapsed<.97)return true;
      roomSound.play('stamp');return false;
    });
  }
  function read(){
    const entry=letters.get(selected);
    if(!entry)return inbox();
    const waitForMain=options.dayOnly||(entry.pending&&options.study);
    panel(top(entry.when)+`
      <div class="wishBody" tabindex="0" aria-label="信的正文"></div>
      <div class="wishEnd">${seal(entry.stamp)}<b>今天的麦麦</b></div>
      ${waitForMain?'<div class="wishTip">在手机版看过十二级的亮灯和烟花，就能放出心愿烟花。</div>':''}
      ${line(waitForMain?'':action('replay',entry.pending?'放出心愿烟花':'再看烟花'),action('print',icon('download')+' 保存信纸','wishGo'))}
      ${temporary.has(selected)&&!preview?line(action('retry','重试保存')):''}
      ${line(action('inbox','回信匣','wishLink'),action('delete','删除这封信','wishLink'))}
      <div class="wishTip" role="status">${temporary.has(selected)?warning():'这封信只保存在当前浏览器。'}</div>`,'read');
    $('.wishBody').textContent=entry.body;
  }
  function remove(){
    if(!temporary.has(selected)&&!persist(selected,null)){
      $('.wishTip').textContent='删除失败，请稍后重试。';return;
    }
    if(temporary.has(selected))removeDraft(temporary.get(selected));
    letters.delete(selected);temporary.delete(selected);selected=null;inbox();
  }
  function askRemove(){
    const item=letters.get(selected);
    panel(`<div class="wishBrand">${icon('mail')} ${date(item.when,true)}</div>${heading('要删除这封信吗？')}
      <p>删除后，这封信就从信匣里消失了。<br>已经下载的信纸会保留。</p>
      ${line(action('read','留下它','wishGo'),action('erase','确认删除'))}
      <div class="wishTip" role="status"></div>`,'delete');
  }

  // 信纸落入信封，翻下封口，封贴升到窗外。
  function envelope(stamp){
    return `<div class="wishEnvelope" aria-hidden="true">
      <div class="wishFlap"><svg viewBox="0 0 200 76"><path d="M2 2 90 69Q100 77 110 69L198 2Z"/></svg></div>
      <div class="wishSlip">${icon('heart')}</div>
      <svg class="wishPocket" viewBox="0 0 200 132">
        <path fill="#ffdeb4" d="M2 3 100 73 198 3V121Q198 130 189 130H11Q2 130 2 121Z"/>
        <path fill="#fff0cd" d="M4 126 90 62Q100 55 110 62L196 126"/>
        <path stroke="#f29086" stroke-dasharray="7 7" stroke-width="4" d="M15 118H185"/>
      </svg>${seal(stamp)}</div>`;
  }
  async function celebrate(replay=false){
    const entry=letters.get(selected);
    const brief=temporary.has(selected);
    if(options.dayOnly||(options.study&&entry.pending))return read();
    const first=!!entry.pending;
    options.onSky?.();
    const token=render('sky',`<div class="wishNight">
      <canvas width="480" height="840" role="img" aria-label="麦麦坐在窗前，看${marks[entry.stamp]}烟花"></canvas>
      ${closeBtn}<div class="wishShade" aria-hidden="true"></div>
      <span class="wishLoading">正在打开窗户…</span>
      ${replay?'':envelope(entry.stamp)}
      <div class="wishThanks">${heading(brief?'信还没存好':first?'轮到你的烟花啦！':replay?'又见到这朵烟花啦':'愿望收好啦！')}
        <div role="status">${brief?warning():'这朵'+marks[entry.stamp]+'烟花，送给未来的麦麦。'}</div>
        ${brief?recovery()+line(action('inbox','我的信匣','wishLink'),action('read','拆开看看','wishLink')):
          line(action('inbox','我的信匣'),action('read',icon('mail')+(replay?' 回到信纸':' 拆开看看'),'wishGo'))}
      </div></div>`);
    const night=$('.wishNight'),canvas=$('canvas'),ctx=canvas.getContext('2d');
    const pics=await pictures;
    if(token!==revision)return;
    $('.wishLoading').remove();
    if(!pics){
      night.classList.add('wishFallback');
      $('#wishTitle').textContent=brief?'信还没存好':'夜景还没准备好';
      $('[role=status]').textContent=brief?'信件只在本页保留，请保存信纸。':'信已放进信匣，稍后可以重新看烟花。';
      return;
    }
    const [room,cat]=pics,style=entry.stamp;
    const scene={room,cat,style,glyph:wishSky.shapes(style),hug:first?options.hug!==false:entry.hug};
    let t=0,heard=false,stamped=replay;
    const delay=replay?0:1.38;
    function paint(){wishSky.paint(ctx,t,scene)}
    function resize(){
      if(token!==revision)return;
      const scale=Math.min(2,devicePixelRatio||1);
      canvas.width=Math.max(1,Math.round(canvas.clientWidth*scale));
      canvas.height=Math.max(1,Math.round(canvas.clientHeight*scale));
      paint();
    }
    resize();
    observer=new ResizeObserver(resize);observer.observe(canvas);
    night.classList.add(replay?'wishReplay':'wishSending');
    clock(token,elapsed=>{
      t=reduced.matches?2.1:Math.min(2.1,Math.max(0,elapsed-delay));
      if(!stamped&&!reduced.matches&&elapsed>=.97){roomSound.play('stamp');stamped=true}
      if(!heard&&t>=.48){roomSound.play('boom');heard=true}
      if(t>0)paint();
      // 看清封贴烟花才标记为已放。途中关闭或夜景失败，可以从手信继续。
      if(t>=1.27&&entry.pending){
        entry.hug=scene.hug;entry.pending=false;
        if(!temporary.has(selected))persist(selected,entry);
      }
      return t<2.1;
    });
  }

  function open(config){
    if(box.open)return;
    options=config;
    fetchSaved();
    box.style.setProperty('--wishPoses','url("'+options.poses+'")');
    // 即使夜景资源迟迟未加载，仍可拆信和下载信纸。
    pictures=Promise.race([options.art().catch(()=>null),new Promise(ok=>setTimeout(()=>ok(null),6000))]);
    window.visualViewport?.addEventListener('resize',fit);
    window.visualViewport?.addEventListener('scroll',fit);
    window.addEventListener('resize',fit);
    document.addEventListener('visibilitychange',visibility);visibility();
    roomSound.play('page');
    if(config.playPending&&!config.dayOnly&&(selected=waiting()))celebrate(true);
    else compose();
  }
  const actions={
    close,write:compose,inbox,seal:send,read,retry,replay:()=>celebrate(true),
    print:()=>printPage(0),delete:askRemove,erase:remove
  };
  box.addEventListener('click',event=>{
    const button=event.target.closest('button[data-wish]');
    if(!button||button.disabled)return;
    roomSound.resume();
    actions[button.dataset.wish]?.();
  });
  box.addEventListener('cancel',event=>{
    event.preventDefault();
    if(view==='delete'||view==='print')read();
    else close();
  });

  // 用实际字宽换行，保留空行和组合表情。极多的换行按页生成，控制手机画布大小。
  function stationery(entry,cat,page){
    const paper=document.createElement('canvas');
    paper.width=1080;
    const c=paper.getContext('2d');
    const face='"Yuanti SC","PingFang SC","Microsoft YaHei",sans-serif';
    const pen='500 46px "Kaiti SC","STKaiti","PingFang SC",sans-serif';
    const ink='#51312c',rose='#a33e54';
    c.font=pen;
    const lines=[];
    const split=Intl.Segmenter?new Intl.Segmenter('zh',{granularity:'grapheme'}):null;
    for(const paragraph of entry.body.split('\n')){
      let str='';
      for(const part of split?split.segment(paragraph):paragraph){
        const ch=split?part.segment:part;
        if(str&&c.measureText(str+ch).width>888){
          lines.push(str);str='';
        }
        str+=ch;
      }
      lines.push(str);
    }
    const each=36,pages=Math.ceil(lines.length/each);
    const rows=lines.slice(page*each,(page+1)*each);
    const count=Math.max(10,rows.length);
    const h=paper.height=720+count*82;
    function text(s,x,y,font,color=ink){
      c.font=font;c.fillStyle=color;c.fillText(s,x,y,900);
    }
    function rule(x,y,end,color,width){
      c.beginPath();c.moveTo(x,y);c.lineTo(end,y);c.strokeStyle=color;c.lineWidth=width;c.stroke();
    }
    c.fillStyle='#fff8e5';c.fillRect(0,0,1080,h);
    for(const y of [0,h-28]){
      c.save();c.translate(0,y);c.transform(1,0,-.72,1,0,0);
      for(let i=0;i<11;i++){
        c.fillStyle='#ed8891';c.fillRect(i*108,0,35,28);
        c.fillStyle='#81aeb3';c.fillRect(i*108+54,0,35,28);
      }
      c.restore();
    }
    text('麦 麦 的 心 愿 邮 局',86,135,'bold 36px '+face,rose);
    text('给未来的麦麦',82,244,'bold 77px '+face);
    text(date(entry.when),88,329,'bold 34px '+face,'#946358');
    // 邮票使用小屋已有的煎饺帽立绘。
    c.save();c.translate(871,213);c.rotate(.092);
    c.fillStyle='#fbd3ad';c.fillRect(-103,-122,206,248);
    c.setLineDash([9,7]);c.strokeStyle='#bc695c';c.lineWidth=4;
    c.strokeRect(-114,-133,228,270);c.setLineDash([]);
    if(cat)c.drawImage(cat,cat.width/2,0,cat.width/2,cat.height/2,-116,-114,232,232);
    else{
      c.textAlign='center';
      text('麦麦',0,-21,'bold 58px '+face);
      text('心愿邮局',0,38,'bold 33px '+face,rose);
    }
    c.fillStyle=rose;c.fillRect(-103,80,206,46);
    c.textAlign='center';text('L v . 1 2',0,114,'bold 34px '+face,'#fff7d9');c.restore();
    c.strokeStyle='#a0574ab3';c.lineWidth=4;
    for(let k=0;k<3;k++){
      const y=280+k*19;
      c.beginPath();c.moveTo(612,y);c.bezierCurveTo(675,y-41,734,y+41,803,y);c.stroke();
    }
    rule(85,385,995,'#c79277',3);
    for(let i=0;i<count;i++){
      const y=469+82*i;
      rule(85,y+18,995,'#e5c9a8',2);
      if(rows[i])text(rows[i],94,y,pen);
    }
    // 与许愿动画用同一套封贴轮廓。
    c.save();c.translate(658,h-171);c.rotate(-.12);
    const tone=['#e39537','#dc5a74','#9675b5'][entry.stamp];
    for(const [r,color] of [[75,tone],[68,'#fff7d9'],[63,tone]]){
      c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fillStyle=color;c.fill();
    }
    c.scale(.77,.77);c.fillStyle='#fff8dc';c.beginPath();
    for(const loop of wishSky.shapes(entry.stamp)){
      c.moveTo(...loop[0]);for(const p of loop)c.lineTo(...p);c.closePath();
    }
    c.fill('evenodd');c.restore();
    text('今天的麦麦',761,h-155,'bold 44px '+face,rose);
    if(cat)c.drawImage(cat,options.dayOnly||entry.pending||entry.hug?0:cat.width/2,options.dayOnly||entry.pending?0:cat.height/2,cat.width/2,cat.height/2,71,h-291,245,245);
    if(pages>1)text((page+1)+' / '+pages,383,h-119,'bold 30px '+face,rose);
    let url;
    try{url=paper.toDataURL('image/png')}
    catch(error){
      // 直接双击分文件版时，浏览器可能禁止导出同目录的 WebP。
      if(cat&&error.name==='SecurityError')return stationery(entry,null,page);
      throw error;
    }finally{paper.width=paper.height=1}
    if(url==='data:,')throw Error('canvas');
    return {url,pages};
  }
  async function printPage(page){
    const entry=letters.get(selected);
    const token=panel(`${heading('把信纸收进相册')}<div class="wishProof" role="status">正在铺开信纸…</div>
      ${line(action('read','回到信纸'))}`,'print');
    const pics=await pictures;
    if(token!==revision)return;
    try{
      const {url,pages}=stationery(entry,pics?.[1],page);
      const paging=pages>1?line(
        (page?action('prev','上一页','wishLink'):'')+`<span>${page+1} / ${pages}</span>`+
        (page+1<pages?action('next','下一页','wishLink'):'')
      ):'';
      $('.wishProof').innerHTML=`<img alt="给未来的麦麦的许愿信">${paging}`;
      const prev=$('[data-wish=prev]'),next=$('[data-wish=next]');
      if(prev)prev.onclick=()=>printPage(page-1);
      if(next)next.onclick=()=>printPage(page+1);
      const name='麦麦的许愿信-'+date(entry.when)+(pages>1?'-'+(page+1):'')+'.png';
      $('.wishInside').lastElementChild.insertAdjacentHTML('beforeend',
        `<a download="${name}" class="wishGo">${icon('download')}${pages>1?'下载本页':'下载信纸'}</a>`);
      $('a[download]').href=$('.wishProof img').src=url;
      $('.wishInside').insertAdjacentHTML('beforeend','<div class="wishTip">也可以长按图片保存到相册。</div>');
    }catch{
      $('.wishProof').textContent='没能生成图片，信仍在信匣里。请返回重试。';
    }
  }
  return {open,hasPending};
})();
