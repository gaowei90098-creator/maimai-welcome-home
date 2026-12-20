// 手机竖屏下，每个取景都能单独停留。切换场景不推进剧情，也不会改掉第一段回忆。
function createExploration({memory,drawRoom,words,sprite,button,display,tip,sound}){
  const $=id=>document.getElementById(id),room=$('room');
  const pages=['porch','studio','home','desk','grass'];
  const tabs=[...$('places').querySelectorAll('button')];
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  let place='home',request=0,swipe,swiped=false;
  const lawn=meadowScene.create($('lawn'),$('runner'),sound,words,still);
  const pen=$('firePen'),ctx=pen.getContext('2d');
  const {shapes,clamp}=wishSky;
  let style=1,glyph=shapes(style),path=[],press=null,elapsed=2.1,penFrame,lastFrame,heard=true;
  const secondary=(name,id)=>button(name,id,'secondary');
  function paint(c=ctx,t=elapsed,snapshot=false){
    wishSky.paint(c,t,{room:artFiles.get('dusk'),cat:artFiles.get('poses'),style,glyph,path,snapshot,hug:memory.photo!==1});
  }
  function redrawPath(raw){
    const aspect=pen.width*840/(pen.height*480);
    raw=raw.map(([x,y])=>[x*aspect,y]);
    const xs=raw.map(p=>p[0]),ys=raw.map(p=>p[1]);
    const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;
    if(Math.max(w,h)<21)return null;
    const ratio=Math.min(172/Math.max(w,1),115/Math.max(h,1)),pts=[];
    for(let i=1;i<raw.length;i++){
      const [ax,ay]=raw[i-1],[bx,by]=raw[i];
      const count=Math.max(1,Math.round(Math.hypot(ax-bx,ay-by)*ratio/3.6));
      for(let j=0;j<count;j++)pts.push([(ax+(bx-ax)*j/count-x-w/2)*ratio,(ay+(by-ay)*j/count-y-h/2)*ratio]);
    }
    return [pts.length>190?Array.from({length:190},(_,i)=>pts[Math.floor(pts.length*i/190)]):pts];
  }
  function fitPen(){
    if(place!=='paint'||!pen.clientWidth)return;
    const scale=Math.min(2,devicePixelRatio||1);
    pen.width=Math.round(pen.clientWidth*scale);pen.height=Math.round(pen.clientHeight*scale);paint();
  }
  new ResizeObserver(fitPen).observe(pen);
  function animate(now){
    if(place!=='paint')return;
    if(document.hidden){lastFrame=null;penFrame=requestAnimationFrame(animate);return}
    if(lastFrame!=null)elapsed+=Math.min(.09,(now-lastFrame)/1000);
    lastFrame=now;
    if(!heard&&elapsed>=.48){sound('boom');heard=true}
    paint();
    if(elapsed<2.1)penFrame=requestAnimationFrame(animate);
  }
  document.addEventListener('visibilitychange',()=>{lastFrame=null});
  function launch(custom){
    cancelAnimationFrame(penFrame);press=null;path=[];
    style=custom?-1:(style+1)%3;glyph=custom||shapes(style);
    elapsed=still.matches?2.1:0;lastFrame=null;heard=false;
    words(custom?'这朵烟花，是你画的。':'在窗上画一笔，松手放烟花。');
    penFrame=requestAnimationFrame(animate);
  }
  function point(e){
    const r=pen.getBoundingClientRect();
    return [clamp((e.clientX-r.left)/r.width)*480,clamp((e.clientY-r.top)/r.height)*840];
  }
  function extend(e){
    const p=point(e),a=path.at(-1);
    if(Math.hypot(a[0]-p[0],a[1]-p[1])>=2&&path.length<520)path.push(p);
  }
  pen.onpointerdown=e=>{
    if(press!==null||!e.isPrimary||e.button!==0)return;
    roomSound.resume();press=e.pointerId;pen.setPointerCapture(press);
    cancelAnimationFrame(penFrame);path=[point(e)];elapsed=2.1;paint();
  };
  pen.onpointermove=e=>{if(e.pointerId===press){extend(e);cancelAnimationFrame(penFrame);penFrame=requestAnimationFrame(()=>paint())}};
  pen.onpointerup=e=>{if(e.pointerId===press){extend(e);launch(redrawPath(path))}};
  pen.onpointercancel=pen.onlostpointercapture=e=>{
    if(press===e.pointerId){press=null;path=[];paint()}
  };
  function snapshot(){
    const photo=document.createElement('canvas');
    photo.width=1080;photo.height=1890;
    paint(photo.getContext('2d'),2.1,true);
    try{
      const url=photo.toDataURL('image/png');
      display('sketch','<h2 id="modalTitle">麦麦的烟花照</h2><img id="drawnSky" alt="刚才画的烟花"><div class="row">'+
        secondary('继续画','close')+'<a class="btn" id="keepSky" download="麦麦的烟花照.png">保存照片</a></div>');
      $('drawnSky').src=$('keepSky').href=url;
    }catch{tip('请用单文件版保存照片。')}
  }
  function render(){
    room.classList.toggle('stamped',memory.stamp);
    room.classList.toggle('tasted',memory.ate);
    if(place==='home')return;
    if(place==='porch'){
      $('timeOfDay').hidden=!memory.finished;
      $('timeOfDay').textContent=memory.night?'回到黄昏':'去看夜景';
      words('门铃还是那两个音。',secondary('重看开场','opening')+button('进屋','go-home'));
    }else if(place==='studio'){
      $('tube').classList.toggle('on',memory.tv&&artFiles.ready('memories'));
      $('tvPhoto').innerHTML=memory.photo&&artFiles.ready('memories')?'<i class="photo p'+memory.photo+'"></i>':'';
      words(memory.tv?'麦麦开播啦！':'电视里藏着谁呀？',
        secondary('翻相册','album')+button(memory.tv?'给主播点赞':'调到 12 频道',memory.tv?'like':'tune'));
    }else if(place==='desk'){
      words('信、相册、饼干，先碰哪个？',secondary(memory.stamp?'看小票':'盖爪印','calendar')+button('写信许愿','wish'));
    }else if(place==='grass'){
      words('点草地，我就跑过去！',secondary('跑一圈','race')+button('选照片','choose'));
    }else if(place==='paint'){
      words('在窗上画一笔，松手放烟花。',secondary('换一朵','bloom')+button('拍下来','snapshot'));
    }
  }
  function show(next){
    const from=pages.indexOf(place);
    if(place==='grass')lawn.stop();
    cancelAnimationFrame(penFrame);
    press=null;path=[];swipe=null;
    place=next;room.dataset.place=next;
    for(const section of room.querySelectorAll('.place'))section.hidden=section.id!==next;
    tabs.forEach((el,i)=>{if(pages[i]===next)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current')});
    if(next==='paint'){elapsed=2.1;fitPen()}
    const scene=next==='home'?$(memory.night?'night':'day'):$(next);
    if(!still.matches&&scene.animate&&next!=='home'){
      const dir=from<pages.indexOf(next)?1:-1;
      scene.animate([{opacity:.74,transform:'translateX('+dir*4+'%)'},{opacity:1,transform:'none'}],{duration:230,easing:'ease-out'});
    }
    drawRoom();
    if(next==='grass')lawn.start();
  }
  async function go(next){
    const token=++request;
    if(next===place){drawRoom();return true}
    const files={porch:[memory.night?'horizon':'house'],home:[],grass:['horizon','run','cast'],paint:['dusk','poses'],desk:[memory.night?'evening':'day'],studio:[memory.night?'evening':'day']};
    if(!files[next])return;
    const timer=setTimeout(()=>{if(token===request)tip('稍等一下，马上就到…',1000)},350);
    try{await artFiles.all(files[next])}
    catch{if(token===request)tip('这一页没加载好，点地名可以重试。');return}
    finally{clearTimeout(timer)}
    if(token!==request||$('sheet').open||!$('stage').hidden||$('wishBox')?.open)return;
    $('tip').hidden=true;
    show(next);
    if(['studio','desk'].includes(next)&&!artFiles.ready('memories')){
      artFiles.load('memories').then(()=>{if(token===request&&next==='studio')render()}).catch(()=>{});
    }
    return true;
  }
  function reset(){
    ++request;
    if(place!=='home')show('home');
  }
  function pose(name,index){
    const friend=$(place)?.querySelector('.friend');
    if(!friend)return;
    sprite(friend,name,index);
    if(place==='desk')$('deskBear').classList.toggle('gone',name==='cast'&&index===3);
  }
  function action(id,event){
    switch(id){
      case 'bell':sound('doorbell');$('ringDoor').classList.add('lit');words('叮咚！麦麦回来啦。');
        setTimeout(()=>$('ringDoor').classList.remove('lit'),710);break;
      case 'race':lawn.race();break;
      case 'run':{
        const r=$('grass').getBoundingClientRect();
        if(event.detail)lawn.move((event.clientX-r.left)/r.width);else lawn.other();break;
      }
      case 'jump':lawn.jump();break;
      case 'snapshot':snapshot();break;
      case 'bloom':launch();break;
    }
  }
  // 原物件的单击与换页手势互斥。照片、画布和对话框保留各自的触控规则。
  room.addEventListener('pointerdown',e=>{
    swiped=false;swipe=null;
    if(!e.isPrimary||e.button!==0||place==='paint'||e.target.closest('header,#dialogue,#wishTab,#echoToggle,[data-do=cat],.biscuit,#packet'))return;
    swipe=[e.pointerId,e.clientX,e.clientY];
  });
  room.addEventListener('pointercancel',()=>swipe=null);
  room.addEventListener('pointerup',e=>{
    if(!swipe||swipe[0]!==e.pointerId)return;
    const dx=e.clientX-swipe[1],dy=e.clientY-swipe[2];swipe=null;
    if(Math.abs(dx)<44||Math.abs(dx)<Math.abs(dy)*1.5)return;
    swiped=true;
    const next=pages[pages.indexOf(place)+(dx<0?1:-1)];
    if(next)tabs[pages.indexOf(next)].click();
  });
  room.addEventListener('click',e=>{
    if(e.detail&&swiped){e.preventDefault();e.stopPropagation();swiped=false}
  },true);
  return {render,go,reset,pose,action,cancelPending(){++request},get place(){return place}};
}
