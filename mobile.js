(()=>{
'use strict';
const $=id=>document.getElementById(id), game=$('game'),paper=$('paper'),sheet=$('sheet');
const query=new URLSearchParams(location.search),preview=query.get('preview')==='1';
const storage='maimai.lv12.phone.1';
const defaults={fieldSeen:false,letterRead:false,first:'',photo:null,finished:false,night:false,ate:false,tv:false,stamp:false,opened:false,seen:false,step:'home'};
let memory={...defaults};
try{if(!preview)Object.assign(memory,JSON.parse(localStorage.getItem(storage))||{})}catch{}
if(![1,2].includes(memory.photo))memory.photo=null;
// 允许先读信时，保留尚未播放的庆祝和已到达的相册。
const canRead=()=>memory.finished||memory.letterRead;
const resumeAlbum=()=>memory.opened&&!memory.photo&&memory.fieldSeen;
let backToCard=false,letterObserver;
let locked=false,serial=0,poseTimer,tipTimer,lastTap=-Infinity,gesture,showPhoto=memory.photo||1,pet=0,homeReady;
const save=()=>{try{if(!preview)localStorage.setItem(storage,JSON.stringify(memory))}catch{}};
const record=what=>{memory.first||=what;save()};
const sound=roomSound.play;
const icon=name=>`<svg aria-hidden="true"><use href="#${name}"/></svg>`;
const button=(title,act,cls='btn')=>`<button data-do="${act}" class="${cls}">${title}</button>`;
const photo=(i,label=titles[i]||'麦麦')=>`<span role="img" aria-label="${label}" class="photo p${i}"></span>`;
const title=(text,kicker='麦麦的小屋')=>`<div class="kicker">${icon('paw')}${kicker}</div><h2 id="modalTitle">${text}</h2>`;
const row=html=>`<div class="row">${html}</div>`;
const cover=$('cover');
const explore=createExploration({memory,drawRoom,words,sprite,button,display,tip,sound});
const companion=createCompanion({heart,sound,feed:()=>{record('snacks');visit('snacks')},
  ready:()=>!locked&&artFiles.ready('poses')});
let bites=0,lastAction='';
function move(next){
  hide();clearTimeout(poseTimer);
  explore.go(next).then(arrived=>{if(arrived&&!locked)pose()});
}
function tip(text,ms=2200){
  clearTimeout(tipTimer);$('tip').hidden=false;$('tip').textContent=text;
  tipTimer=setTimeout(()=>$('tip').hidden=true,ms);
}
function toggle(){
  let on=false;
  try{on=roomSound.toggle()}catch{tip('未能开启声音，可以静音继续。')}
  document.querySelectorAll('.audio').forEach(el=>{
    el.innerHTML=icon(on?'music':'muted');el.setAttribute('aria-pressed',String(on));el.setAttribute('aria-label',on?'关闭声音':'打开声音');
  });
}
function bindArt(){
  for(const id of ['sunset','dusk','poses','details','cast','memories','maimai','day','evening','house','horizon','run']){
    document.documentElement.style.setProperty('--'+id,'url("'+artFiles.url(id)+'")');
  }
}
function sprite(el,sheet,i){
  catMotion.release(el);
  el.dataset.cel=sheet+i;
  const three=['details','cast','run'].includes(sheet),cols=three?3:2;
  el.style.backgroundImage='var(--'+sheet+')';
  el.style.backgroundSize=(cols*100)+'% 200%';
  el.style.backgroundPosition=i%cols*100/(cols-1)+'% '+(i>=cols?100:0)+'%';
}
// 窗边以颈圈为轴。下半身固定，帽檐和扶帽的前爪一起转，怀里的小熊晚半拍靠拢。
const acting=document.createElement('canvas');
acting.width=acting.height=600;
const ink=acting.getContext('2d');
function seat(hug){
  const actor=$('watch');
  acting.remove();sprite(actor,'poses',hug?2:3);
}
function windowAct(t,hug){
  const actor=$('watch');
  if(!acting.isConnected){actor.append(acting);actor.style.backgroundImage='none'}
  const a=artFiles.get('poses'),w=a.naturalWidth/2,h=a.naturalHeight/2;
  const ramp=(start,d)=>{const q=Math.max(0,Math.min(1,(t-start)/d));return q*q*(3-2*q)};
  const look=ramp(4.06,.40)-ramp(4.75,.53);
  const bloom=ramp(6.19,.41)-ramp(7.65,1.02);
  const follow=ramp(9.42,.50)-ramp(10.34,1.13);
  const tilt=look*.052+bloom*.076+follow*.041;
  const draw=()=>ink.drawImage(a,hug?0:w,h,w,h,0,0,256,256);
  ink.setTransform(600/256,0,0,600/256,0,0);ink.clearRect(0,0,256,256);
  // 沿下颌、项圈和熊耳的原画轮廓分层。颈部边缘相互覆盖，避免抬头时透出背景。
  const upper=new Path2D(hug?
    'M0 0H256V102L189 108Q176 111 174 124L160 132L144 135L97 138L0 173Z':
    'M0 0H256V134L150 140L108 140L88 158L68 159L0 170Z');
  const lower=new Path2D(hug?
    'M0 167L90 139Q104 132 136 133L150 132L159 132L172 127Q176 106 197 108L256 110V256H0Z':
    'M0 168L76 152L86 146L101 139L157 137L256 145V256H0Z');
  const pull=hug?(ramp(6.44,.42)-ramp(7.72,.61)):0;
  ink.save();ink.translate(137,135);ink.rotate(-tilt);ink.translate(-137,-135);
  ink.clip(upper);draw();
  // 灯牌和焰火的反光落进眼睛。
  const x=hug?168:160,y=67;
  ink.globalAlpha=Math.min(1,look+bloom+follow);
  ink.fillStyle='#fff6c7';ink.beginPath();ink.arc(x+1,y-1,2.25,0,Math.PI*2);ink.fill();
  ink.restore();
  ink.save();
  // 身体微微前倾，手臂和熊一起收近，坐垫上的支点不动。
  ink.transform(1,0,.032*pull,1,-.032*pull*230,0);
  ink.clip(lower);draw();ink.restore();
}
function pose(name,i){
  if(!name){
    const hug=explore.place==='home'&&memory.photo===2&&artFiles.ready('cast');
    name=hug?'cast':'poses';i=hug?3:0;
  }
  if(name==='cast'&&!artFiles.ready('cast')){
    const desired=i;name='poses';i=1;
    const at=poseTimer;
    artFiles.load('cast').then(()=>{if(!locked&&poseTimer===at)pose('cast',desired)}).catch(()=>{});
  }
  const carrying=$('hero').classList.contains('carrying');
  const hugged=carrying||(name==='cast'&&i===3);
  sprite($('hero'),name,i);explore.pose(name,i);
  $('day').classList.toggle('hugging',hugged);
  $('hero').classList.toggle('holding',name!=='poses'||i!==0);
  $('bear').classList.toggle('gone',hugged);
}
function react(sheet,i,time=1420){
  clearTimeout(poseTimer);poseTimer=setTimeout(()=>pose(),time);pose(sheet,i);
  const actor=explore.place==='home'?$('hero'):$(explore.place)?.querySelector('.friend');
  catMotion.respond(actor,artFiles.get(sheet),sheet,i,time);
}
function heart(petting=false){
  const el=$('hearts');el.classList.toggle('petting',petting);
  el.innerHTML=[-1,0,1].map(n=>`<i style="--i:${n}">${icon('heart')}</i>`).join('');
}
function words(line,buttons){
  $('words').textContent=line;
  if(buttons!==undefined)$('actions').innerHTML=buttons;
}
function drawRoom(){
  const night=memory.night&&memory.finished&&artFiles.ready('dusk');
  if(!locked)roomSound.scene(explore.place==='grass'?'home':night||explore.place==='paint'?'night':'home');
  $('day').hidden=night;$('night').hidden=!night;
  $('room').classList.toggle('evening',night);
  $('present').classList.toggle('opened',memory.opened);
  $('present').setAttribute('aria-label',memory.opened?'再看照片':'拆开礼物');
  $('seal').hidden=!memory.stamp;$('pilot').hidden=!memory.tv;
  $('day').classList.toggle('tasted',memory.ate);
  $('wallFrame').hidden=!memory.photo||!artFiles.ready('memories');
  $('wallFrame').innerHTML=memory.photo?photo(memory.photo):'';
  seat(memory.photo===2);
  explore.render();
  if(explore.place!=='home')return;
  if(night){
    words('麦麦，12 级快乐！',button(icon('mail')+' 读信','letter','secondary')+button(icon('book')+' 我的纪念卡','card'));
  }else if(memory.photo){
    words(memory.photo===2?'小熊也想一起看晚霞。':'风有点大，帽子扶好啦。',button('换一张','choose','secondary')+button('去窗边 '+icon('right'),'celebrate'));
  }else if(resumeAlbum()){
    words('照片还在这里，挑一张吧。',button('继续选照片 '+icon('right'),'choose'));
  }else if(memory.opened){
    words('这张照片里，藏着一阵风。',button('看看照片 '+icon('right'),'gift'));
  }else words('麦麦，给你留了份礼物。',button('翻相册','album','secondary')+button(icon('bow')+' 拆开礼物','gift'));
}
function welcome(){
  if(explore.place!=='home'||memory.opened||memory.night||sheet.open)return;
  words('你回来啦～！……咦？');react('poses',1,1300);
  const token=serial;
  setTimeout(()=>{if(token===serial&&!sheet.open&&!memory.opened&&!locked)words('这句我来说。麦麦，欢迎回家！')},1660);
}
function display(mode,contents){
  letterObserver?.disconnect();
  ++serial;gesture=null;sheet.dataset.mode=mode;paper.innerHTML=contents;
  if(!sheet.open)sheet.showModal();
  paper.scrollTop=0;
}
function hide(){
  letterObserver?.disconnect();
  ++serial;gesture=null;if(sheet.open)sheet.close();
}
function goBack(){
  if(locked)return;
  const mode=sheet.dataset.mode;
  if(mode==='save'){openCard(sheet.dataset.returnSide||'front');return}
  if(['select','albumLoading','albumError','fieldError'].includes(mode)&&backToCard){
    backToCard=false;openCard('front');return;
  }
  if(['photo','select','letter','note','albumLoading','albumError','fieldError','nightError','portraitError'].includes(mode))memory.step='home';
  if(mode==='journal'&&memory.step==='select'){pick();return}
  hide();drawRoom();save();
}
function journal(){
  const entries=[['tv','老电视','12 频道'],['calendar','签收小票',memory.stamp?'已盖章':'留个爪印'],['snacks','吃饼干','尝一小口'],['bear','抱小熊','抱一会儿'],['chime','风铃','听听晚风'],['letter',canRead()?'给麦麦的信':'小便签','桌上的信封']];
  const main=memory.night?button('我的纪念卡','card'):memory.photo?button('坐到窗边','celebrate'):resumeAlbum()?button('继续选照片','choose'):button('看看礼物','gift');
  const extra=[['wish','写信许愿'],['opening','重看开场']];
  if(memory.photo)extra.push(['choose','换照片']);
  if(memory.finished)extra.push(['celebrate','重温亮灯和烟花'],['switch',memory.night?'回到黄昏':'去看夜景']);
  display('journal',title('客厅手册','麦麦，欢迎回家！')+'<p class="hint">摸摸帽子，碰鼻尖，挠肚皮，击个掌。<br>饼干可以点，也能拖到麦麦嘴边。<br>在客厅点「学我说话」，可以变声或学节奏。</p>'+`<div class="grid">${entries.map(([action,name,sub])=>button(name+'<small>'+sub+'</small>',action,'tile')).join('')}</div>`+row(main)+row(extra.map(([id,name])=>button(name,id,'link')).join('')));
}
async function unwrap(){
  if(resumeAlbum())return pick();
  if(!artFiles.ready('maimai')){
    let mark=serial;
    const timer=setTimeout(()=>{
      if(mark!==serial)return;
      display('portraitLoading',title('正在打开礼物…'));mark=serial;
    },360);
    try{await artFiles.load('maimai')}catch{
      if(mark===serial)display('portraitError',title('照片还没到')+row(button('重试','gift')));return;
    }finally{clearTimeout(timer)}
    if(mark!==serial)return;
  }
  const first=!memory.opened;
  if(first)explore.reset();
  if(first){record('gift');memory.opened=true}
  memory.step='photo';save();drawRoom();sound('page');
  react('cast',1,700);
  if(first&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    hide();const token=serial;
    locked=true;
    await new Promise(ok=>setTimeout(ok,340));locked=false;
    if(token!==serial)return;
  }
  display('photo',title('麦麦，欢迎回家！',first?'这句让我来说':'给麦麦的小纸条')+
    `<button class="portrait" data-do="unfold" aria-label="打开头像照片"><span></span><i></i><i></i></button>
     <p>这顶煎饺帽，好像有点挤。</p>`+row(button('推开头像框 '+icon('right'),'unfold'))+
     (memory.photo?button('重新选一张','choose','link'):''));
}
paper.addEventListener('pointerdown',e=>{
  const frame=e.target.closest('.portrait');if(!frame||locked||!e.isPrimary)return;
  gesture={frame,x:e.clientX,y:e.clientY,id:e.pointerId};frame.setPointerCapture(e.pointerId);
});
paper.addEventListener('pointermove',e=>{
  if(gesture&&gesture.id===e.pointerId)gesture.frame.style.setProperty('--slide',Math.min(1,Math.abs(e.clientX-gesture.x)/88));
});
let suppress=0;
function release(e){
  if(!gesture||gesture.id!==e.pointerId)return;
  const dx=Math.abs(e.clientX-gesture.x),dy=Math.abs(e.clientY-gesture.y);
  gesture.frame.style.removeProperty('--slide');gesture=null;
  if(e.type==='pointercancel'||Math.max(dx,dy)>9){
    suppress=performance.now()+400;
    if(e.type==='pointerup'&&dx>42&&dx>dy*1.3&&!locked)unfold();
  }
}
paper.addEventListener('pointerup',release);paper.addEventListener('pointercancel',release);
async function unfold(){
  if(locked)return;
  locked=true;sound('bell');paper.querySelector('.portrait')?.classList.add('push');
  await new Promise(r=>setTimeout(r,260));
  locked=false;meadow();
}
async function pick(){
  memory.fieldSeen=true;memory.step='select';save();
  if(!artFiles.ready('memories')){
    display('albumLoading',title('相片正在显影…','麦麦的相册')+'<p>等两张照片都到了，再挑喜欢的那张。</p>');
    const token=serial;
    try{await artFiles.load('memories')}catch{
      if(token===serial)display('albumError',title('相片还没洗好','麦麦的相册')+
        '<p>选照片的进度已经留好了。</p>'+row(button('重新加载照片','choose')));
      return;
    }
    if(token!==serial)return;
  }
  sound('page');
  display('select',title('想带走哪一张？','麦麦的相册')+
    `<div class="prints">${[1,2].map(i=>button(photo(i)+`<b aria-hidden="true">${titles[i]}</b>`,'pick'+i,'print')).join('')}</div>`+
    `<p class="hint">照片会放进小相框，印上纪念卡。</p>`+button('再去草地跑一次','field','link'));
}
function choose(n){
  if(!artFiles.ready('memories'))return pick();
  const fromCard=backToCard;backToCard=false;
  if(!fromCard)explore.reset();
  memory.first||='album';memory.photo=showPhoto=n;memory.step='home';save();hide();drawRoom();sound('heart');
  if(fromCard){pose();openCard()}
  else if(memory.night){pose();heart();words('相框和纪念卡都换好啦。')}
  else{react(n===2?'cast':'poses',n===2?3:1,1600);heart()}
}
function read(allowEarly=false){
  sound('page');
  if(!canRead()&&!allowEarly){
    display('note',title('给你留了座。','桌上的便签')+`<p>在窗边，能看见晚霞的那个位置。<br>等天黑了，再来拆这封信吧。</p>`+row(button(memory.photo?'去窗边':resumeAlbum()?'继续选照片':'拆开礼物',memory.photo?'celebrate':'gift'))+
      row(button(icon('mail')+' 写信许愿','wish','link')));
    return;
  }
  memory.letterRead=true;memory.step='letter';save();roomSound.scene('night');
  const pending=memory.finished&&wishBox.hasPending();
  const replay=memory.finished?'重温亮灯和烟花':'补看亮灯和烟花';
  const l=makeLetter(memory);
  display('letter',title(l[0],'给麦麦的一封信')+
    `<article class="letter" tabindex="0" aria-label="给麦麦的信，向下滚动继续阅读">${l.slice(1,-1).map(t=>'<p>'+t+'</p>').join('')}<strong>愿你像风一样自由，<br>像晚霞一样灿烂。</strong></article>`+
    '<div class="letterActions">'+
    row(button(icon('book')+' 收下纪念卡','card'))+
    (pending?row(button('放出心愿烟花','pendingWish','wishInvite')):'')+
    row(button(icon('mail')+' 写信许愿','wish','link')+button(replay,'celebrate','link'))+'</div>');
  const body=paper.querySelector('.letter');
  const more=()=>body.classList.toggle('more',body.scrollHeight-body.scrollTop>body.clientHeight+2);
  body.addEventListener('scroll',more,{passive:true});
  letterObserver=new ResizeObserver(more);letterObserver.observe(body);more();
  // 读信时准备两面，避免按下翻面后再做复杂排版。
  const token=serial;
  setTimeout(async()=>{
    for(const side of ['front','back']){
      if(token!==serial||document.hidden)return;
      try{await keepsake.image(side,{...memory},memory.photo)}catch{return}
    }
  },450);
}
function receipt(){
  display('receipt',title('麦麦亲爪签收','送达麦麦家')+
    `<div class="ticket"><b>收件人　麦麦</b><p>小包裹　一份晚霞</p><div class="stamp">${memory.stamp?'<b>'+icon('paw')+'麦麦签收</b>':'盖章处'}</div></div>`+
    `<p>${memory.stamp?'爪印也会留在纪念卡上。':'爪子借我用一下？'}</p>`+row(memory.stamp?button('收好啦','close'):button(icon('paw')+' 盖个爪印','stamp')));
}
function television(on=memory.tv){
  display('tv',title(on?'麦麦，开播啦！':'咦，没信号？','麦麦广播站')+
    `<div class="tvset"><div>${on?photo(0,'麦麦戴着耳机'):'<b>转动旋钮</b>'}<small>CH ${on?'12':'11'}</small></div>${button('<i></i> 换台','dial','dial')}</div>`+
    `<p>${on?'今晚只有一位观众……<br>怎么主播也是我？':'试试那个小旋钮。'}</p>`+
    row(on?button(icon('heart')+' 给主播点赞','like'):button('调到 12 频道','dial')));
}
function visit(id){
  if(id==='snacks'){
    memory.ate=true;
    for(const el of document.querySelectorAll('.biscuit')){
      el.classList.remove('bitten');void el.offsetWidth;el.classList.add('bitten');
    }
  }
  if(memory.night&&explore.place==='home'){
    hide();drawRoom();save();
    const [frame,caption,fx]={
      cat:[2,'摸到煎饺帽了！再摸一下？','cat'],
      bear:[3,'小熊说它想抱我。好吧，是我想抱它。','bear'],
      snacks:[4,'嘘，偷偷吃一口。……咔嚓！','bite'],
      like:[5,'收到一颗来自麦麦的爱心！','heart'],
      chime:[1,'听，晚风也来串门了。','bell']
    }[id];
    sound(fx);words(caption);
    const token=serial;
    if(id==='like'||id==='bear')heart();
    const actor=$('watch');
    artFiles.load('cast').then(()=>{
      if(token===serial&&!locked&&memory.night){
        sprite(actor,'cast',frame);
        catMotion.respond(actor,artFiles.get('cast'),'cast',frame,2310);
      }
    }).catch(()=>{});
    setTimeout(()=>{if(token===serial&&!locked)drawRoom()},2350);
    return;
  }
  if(explore.place==='grass'||explore.place==='paint')explore.reset();
  hide();drawRoom();save();
  switch(id){
    case 'cat':
      sound('cat');heart();
      if(++pet%2){react('cast',0,900);words('小心，饺子馅要露出来了！')}
      else{react('poses',1);words('好啦，再摸一下。')}
      break;
    case 'bear':react('cast',3,2550);words('小熊说它想抱我。好吧，是我想抱它。');sound('bear');heart();break;
    case 'snacks':react('cast',4,2160);words(['只吃一小口。……咔嚓！','这一块，分你一半。','最后一块，真的！'][bites++%3]);sound('bite');break;
    case 'like':react('cast',5);heart();sound('heart');words('收到一颗来自麦麦的爱心！');break;
    case 'chime':
      sound('bell');react('cast',1);
      $('wave').classList.remove('ring');void $('wave').offsetWidth;$('wave').classList.add('ring');
      words('听，风也来串门了。');break;
  }
  const token=serial;
  setTimeout(()=>{if(token===serial&&!locked)drawRoom()},2700);
}


async function openCard(side='front',saving=false){
  if(!canRead())return read();
  roomSound.scene('night');
  memory.step='home';save();
  const label=side==='long'?'纪念长图':side==='back'?'给麦麦的信':titles[showPhoto];
  const download=`<a class="btn" id="saveImage" download="麦麦的12级纪念·${label}.png" hidden>${icon('download')}${saving?'下载图片':side==='back'?'保存背面':'保存正面'}</a>`;
  const actions=saving?row(button('返回','backCard','secondary')+download)
    :row(button(side==='front'?'翻面读信':'看正面','flip','secondary')+download)
     +row(button('保存长图','long','link')+(side==='front'?button(showPhoto===3?'原照片':'皇冠照','crown','link')+button('换照片','choose','link'):''));
  display(saving?'save':'card',title(saving?'长按图片保存':'我的纪念卡','麦麦的粉丝团 · Lv.12')+
   `<div class="printout"><p role="status" id="washing">照片冲洗中…</p><img id="printImage" alt="${label}" hidden></div>`+actions+
   `<p class="hint">${saving?'下载受限时，可长按图片保存，或在系统浏览器中打开。':'也可以直接长按图片保存。'}</p>`);
  sheet.dataset.side=side;
  if(!saving)sheet.dataset.returnSide=side;
  const token=serial;
  try{
    const url=await keepsake.image(side,{...memory},showPhoto);
    if(serial!==token)return;
    $('saveImage').href=$('printImage').src=url;
    $('washing').hidden=true;$('saveImage').hidden=$('printImage').hidden=false;
  }catch{
    if(token===serial)$('washing').innerHTML='照片没洗好，请重试。'+button('重新生成','retryCard','link');
  }
}
function nightError(){
  memory.step='home';save();drawRoom();
  display('nightError',title('晚霞还没散呢','窗边的约定')+
    '<p>夜景还没加载好。<br>可以先读信，稍后再看亮灯和烟花。</p>'+
    row(button('先读信','earlyRead','secondary')+button('重试夜景','celebrate')));
}
async function switchRoom(){
  const toNight=!memory.night;
  const mark=serial;
  try{await artFiles.load(toNight?'dusk':'sunset')}catch{
    if(mark===serial)display('switchError',title('画面暂时没能打开')+row(button('重新加载','switch')));
    return;
  }
  if(mark!==serial)return;
  explore.reset();memory.night=toNight;hide();drawRoom();save();
}
async function film(kind,names,finish){
  if(locked)return;
  hide();explore.reset();locked=true;clearTimeout(poseTimer);
  const hero=$('hero'),approach=document.createElement('canvas');
  approach.width=approach.height=512;
  if(kind!=='intro')pose();
  $('tip').hidden=true;
  const wait=setTimeout(()=>{cover.hidden=false;$('waitText').textContent='小屋准备中…'},380);
  let images;
  try{images=await artFiles.all(names)}catch{}
  clearTimeout(wait);cover.hidden=true;
  const done=()=>{
    approach.remove();hero.style.transform='';
    hero.classList.remove('walking','carrying');
    $('night').classList.remove('seated');
    pose();locked=false;lastTap=performance.now();finish();
  };
  if(!images){
    locked=false;
    if(kind==='finale')return nightError();
    if(kind==='field'){
      memory.step='home';save();
      display('fieldError',title('草地的画面还没来')+row(button('直接选照片','choose','secondary')+button('再试一次','field')));
      return;
    }
    done();return;
  }
  const hug=memory.photo===2;
  showtime.play(kind,images,{
    done,
    walk(t){
      if($('day').hidden)return;
      if(!approach.isConnected){
        catMotion.release(hero);
        hero.classList.add('walking');hero.classList.toggle('carrying',hug);
        hero.append(approach);
      }
      const q=catMotion.ease(t,.02,.59);
      const c=approach.getContext('2d');c.clearRect(0,0,512,512);
      hero.style.transform='translate('+18*q+'%,'+(-13*q)+'%) scale('+(1-.2*q)+')';
      catMotion.draw(c,images[2],{x:256,y:487,size:448,back:true,t,phase:t*1.9,energy:.9,
        jump:.12*Math.abs(Math.sin(t*11.5))});
    },
    sit(){
      if(!$('day').hidden)$('night').classList.add('seated');
      $('day').hidden=true;$('night').hidden=false;
      seat(hug);
    },
    react(t){windowAct(t,hug)}
  });
}
function meadow(){
  memory.step='select';save();preload(['memories']);
  film('field',['horizon','run','cast'],pick);
}
function celebrate(){
  if(!memory.photo)return unwrap();
  memory.step='window';save();
  film('finale',['dusk','poses','run'],()=>{
    memory.night=memory.finished=true;drawRoom();read();
  });
}
function opening(){
  film('intro',['house','run','details'],async()=>{
    memory.seen=true;save();
    if($('room').hidden)cover.hidden=false;
    if(!await homeReady)return;
    cover.hidden=true;drawRoom();welcome();
  });
}
function handle(id,event){
  if(id.startsWith('go-'))return move(id.slice(3));
  explore.cancelPending();
  switch(id){
    case 'bell':case 'race':case 'run':case 'jump':case 'bloom':case 'snapshot':
      explore.action(id,event);break;
    case 'album':
      backToCard=false;pick();break;
    case 'tune':
      record('tv');memory.tv=true;save();drawRoom();sound('tv');television(true);break;
    case 'seat':
      if(memory.photo)celebrate();
      else display('seat',title('先在这里坐一会儿？','窗边的坐垫')+row(button('去草地玩','go-grass','secondary')+button('选张照片','choose'))+row(button('看看礼物','gift','link')));
      break;
    case 'close':goBack();break;
    case 'journal':sound('page');journal();break;
    case 'tv':record(id);sound('tv');television();break;
    case 'dial':{
      const on=!paper.querySelector('.photo');memory.tv=on;
      save();sound('tv');television(on);drawRoom();break;
    }
    case 'calendar':receipt();break;
    case 'stamp':memory.stamp=true;record('calendar');sound('stamp');receipt();drawRoom();break;
    case 'cat':case 'like':case 'chime':case 'bear':case 'snacks':
      if(id!=='cat'&&id!=='like')record(id);
      visit(id);break;
    case 'letter':read();break;
    case 'earlyRead':read(true);break;
    case 'pendingWish':case 'wish':
      wishBox.open({
        art:()=>artFiles.all(memory.finished?['dusk','poses']:['poses','poses']),poses:artFiles.url('poses'),
        dayOnly:!memory.finished,playPending:id==='pendingWish',hug:memory.photo!==1,
        onSky(){roomSound.scene('night')},
        onClose(){
          roomSound.scene(memory.night||sheet.open&&['card','letter'].includes(sheet.dataset.mode)?'night':'home');
          if(sheet.open&&sheet.dataset.mode==='letter'){
            const invite=paper.querySelector('.wishInvite');
            if(invite&&!wishBox.hasPending())invite.parentElement.remove();
          }
        }
      });
      break;
    case 'gift':unwrap();break;
    case 'unfold':unfold();break;
    case 'choose':
      if(sheet.open&&sheet.dataset.mode==='card')backToCard=true;
      else if(!sheet.open||sheet.dataset.mode!=='albumError')backToCard=false;
      pick();break;
    case 'pick1':case 'pick2':choose(Number(id.slice(-1)));break;
    case 'celebrate':celebrate();break;
    case 'opening':opening();break;
    case 'field':meadow();break;
    case 'switch':switchRoom();break;
    case 'retryCard':openCard(sheet.dataset.side,sheet.dataset.mode==='save');break;
    case 'card':showPhoto=memory.photo;openCard();break;
    case 'flip':sound('page');openCard(sheet.dataset.returnSide==='front'?'back':'front');break;
    case 'long':openCard('long',true);break;
    case 'backCard':openCard(sheet.dataset.returnSide);break;
    case 'crown':showPhoto=showPhoto===3?memory.photo:3;openCard();break;
    case 'retry':location.reload();break;
  }
}
sheet.addEventListener('cancel',e=>{e.preventDefault();goBack()});
sheet.addEventListener('click',e=>{
  if(e.target===sheet&&performance.now()-lastTap>360){
    const r=sheet.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)goBack();
  }
});
document.addEventListener('click',e=>{
  const btn=e.target.closest('[data-do]');if(!btn)return;
  const id=btn.dataset.do,now=performance.now();
  if(id==='audio'){toggle();return}
  if(id==='skip'){showtime.skip();return}
  if((id==='unfold'&&now<suppress)||locked)return;
  // 玩家能在换页后立刻点物件。只阻止同一按钮的连续误点。
  if(e.detail&&e.target.closest('#sheet')&&now-lastTap<215&&btn.dataset.do===lastAction)return;
  lastTap=now;lastAction=id;roomSound.resume();handle(id,e);
});
function preload(names){artFiles.all(names).catch(()=>{})}
async function init(){
  // 重访也完整演出开场。跳过只对本次生效，已选照片、信匣、日夜仍从存档恢复。
  const intro=query.get('intro')!=='0';
  if(!intro&&memory.finished&&memory.night)roomSound.scene('night');
  $('room').hidden=true;
  if(intro)preload(['house','run','details']);
  homeReady=(async()=>{
    if(intro)await Promise.race([artFiles.all(['house','run','details']).catch(()=>{}),new Promise(ok=>setTimeout(ok,2700))]);
    try{
      await Promise.all([artFiles.all(['poses','details']),memory.night
        ?artFiles.load('dusk').catch(async()=>{memory.night=false;await artFiles.load('sunset');tip('先在客厅坐一坐，手册里可以重试夜景。')})
        :artFiles.load('sunset')]);
    }catch{
      cover.hidden=false;
      $('waitText').innerHTML='小屋加载失败，请检查连接。'+button('再试一次','retry','link');return false;
    }
    bindArt();
    if(memory.step==='select'&&memory.opened&&!memory.photo)memory.fieldSeen=true;
    if(resumeAlbum())preload(['memories']);
    if(memory.photo)artFiles.load('memories').then(()=>{$('wallFrame').hidden=false}).catch(()=>{});
    if(memory.photo===2)artFiles.load('cast').then(()=>{if(!locked&&memory.photo===2)pose()}).catch(()=>{});
    sprite($('bear'),'details',4);sprite($('box'),'details',3);sprite($('lid'),'details',3);
    pose();drawRoom();$('room').hidden=false;
    preload(['cast','maimai']);
    setTimeout(()=>preload(['day','evening','horizon','run']),400);
    setTimeout(()=>preload(['memories','dusk',...(memory.night?['sunset']:[])]),1750);
    return true;
  })();
  if(intro){opening();return}
  if(!await homeReady)return;
  cover.hidden=true;
  if(memory.step==='photo')unwrap();
  else if(memory.step==='select')pick();
  else if(memory.step==='letter'&&canRead())read();
  else if(memory.step==='window'&&memory.photo)celebrate();
  else welcome();
}
init();
})();
