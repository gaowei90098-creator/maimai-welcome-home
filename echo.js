// 麦麦学舌。只有按下录音才向系统请求麦克风，一次只保留当前这句的内存缓冲。
function kittenNote(ctx,out,degree,when,duration=.33,volume=.15){
  const root=[277,370,466][degree],tone=ctx.createOscillator(),gain=ctx.createGain();
  const vowel=ctx.createBiquadFilter();
  tone.type='triangle';vowel.type='lowpass';vowel.Q.value=4;
  vowel.frequency.setValueAtTime(1870,when);vowel.frequency.exponentialRampToValueAtTime(820,when+duration*.85);
  tone.frequency.setValueAtTime(root*.72,when);
  tone.frequency.exponentialRampToValueAtTime(root*1.23,when+duration*.28);
  tone.frequency.exponentialRampToValueAtTime(root,when+duration*.6);
  tone.frequency.exponentialRampToValueAtTime(root*.76,when+duration);
  gain.gain.setValueAtTime(.0001,when);gain.gain.linearRampToValueAtTime(volume,when+.032);
  gain.gain.exponentialRampToValueAtTime(.0001,when+duration);
  tone.connect(vowel).connect(gain).connect(out);tone.start(when);tone.stop(when+duration+.015);
  tone.onended=()=>{tone.disconnect();vowel.disconnect();gain.disconnect()};
  return tone;
}

function createEcho({wake}){
  const $=id=>document.getElementById(id),room=$('room'),dock=$('voiceDock'),toggle=$('echoToggle');
  const info=$('echoStatus'),keys=$('echoKeys'),bars=$('echoBars');
  const Audio=window.AudioContext||window.webkitAudioContext;
  const available=!!(Audio&&navigator.mediaDevices?.getUserMedia&&window.MediaRecorder);
  let state='',epoch=0,ctx,track,recorder,speaker,source,meter,deadline,level=0,voice=0,last=0;
  let phrase=null,notes=[],start=0,pulse=0,playing=-1,until=0,parts=[];
  const tones=new Set();
  const btn=(id,title,cls='secondary')=>'<button class="'+cls+'" data-echo="'+id+'">'+title+'</button>';
  const back=btn('menu','返回'),cancel=btn('exit','取消');
  const rhythm=btn('beat','学节奏'),record=btn('record','录一句','btn');
  const menuText='最长 6 秒，录音只在本机变声';
  function show(mode,message,buttons){
    state=mode;room.classList.add('chatting');toggle.setAttribute('aria-expanded','true');
    dock.hidden=false;dock.dataset.mode=mode;info.textContent=message;keys.innerHTML=buttons;
    bars.hidden=!['recording','speaking','listen'].includes(mode);
    wake();
  }
  function release(){
    clearTimeout(deadline);
    if(recorder){
      recorder.onstop=recorder.ondataavailable=recorder.onerror=null;
      if(recorder.state!=='inactive'){try{recorder.stop()}catch{}}
    }
    recorder=null;
    if(track){track.getTracks().forEach(t=>t.stop());track=null}
    source?.disconnect();meter?.disconnect();source=meter=null;parts=[];
    if(speaker){speaker.onended=null;try{speaker.stop()}catch{}speaker.disconnect();speaker=null}
    for(const tone of tones){try{tone.stop()}catch{}}
    tones.clear();level=voice=pulse=0;playing=-1;notes=[];
  }
  function close(){
    if(!state)return;
    epoch++;release();phrase=null;state='';dock.hidden=true;room.classList.remove('chatting');
    toggle.setAttribute('aria-expanded','false');roomSound.duck(1);wake();
  }
  function menu(){
    epoch++;release();phrase=null;roomSound.duck(.24);
    if(!Audio)return show('menu','这里暂时不能播放声音。',btn('exit','摸摸麦麦'));
    if(!available)return show('menu','这里不能录音，来敲一串喵喵声吧。',btn('exit','返回')+rhythm);
    show('menu',menuText,rhythm+record);
  }
  function fail(line){
    epoch++;release();phrase=null;roomSound.duck(.23);
    show('error',line,rhythm+btn('menu','再试试','btn'));
  }
  function audio(){
    if(!Audio)throw Error('audio');
    if(!ctx||ctx.state==='closed')ctx=new Audio();
    if(ctx.state!=='running')ctx.resume().catch(()=>{});
    return ctx;
  }
  function finish(){
    if(state!=='recording'||!recorder)return;
    clearTimeout(deadline);
    show('wait','让我学一下……',cancel);
    try{recorder.stop()}catch{fail('没录清，再试试吧。')}
    track?.getTracks().forEach(t=>t.stop());
    track=null;
  }
  async function recordOne(){
    if(!available)return menu();
    const id=++epoch;release();phrase=null;
    try{
      audio();roomSound.duck(0);
      show('wait','允许使用麦克风后，再说话哦。',cancel);
      const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:false});
      if(id!==epoch||document.hidden){stream.getTracks().forEach(t=>t.stop());return}
      track=stream;
      recorder=new MediaRecorder(stream);
      source=ctx.createMediaStreamSource(stream);meter=ctx.createAnalyser();meter.fftSize=1024;
      source.connect(meter);
      const type=recorder.mimeType;
      recorder.ondataavailable=e=>{if(e.data.size&&id===epoch)parts.push(e.data)};
      recorder.onerror=()=>{if(id===epoch)fail('没能录下来，试试学节奏吧。')};
      recorder.onstop=async()=>{
        if(id!==epoch)return;
        const clip=new Blob(parts,{type:parts[0]?.type||type});release();
        try{
          const decoded=await ctx.decodeAudioData(await clip.arrayBuffer());
          if(id!==epoch)return;
          const pcm=decoded.getChannelData(0),hz=decoded.sampleRate;
          let first=-1,end=0,peak=0;
          for(let i=0;i<pcm.length;i++){
            const value=Math.abs(pcm[i]);peak=Math.max(peak,value);
            if(value>.016){if(first<0)first=i;end=i}
          }
          if(first<0||end-first<hz*.07)return fail('刚才太轻了，再说一句吧。');
          const from=Math.max(0,first/hz-.095),duration=Math.min(decoded.duration,end/hz+.19)-from;
          phrase={decoded,from,duration,volume:Math.min(3.8,.87/peak)};
          play();
        }catch{if(id===epoch)fail('浏览器没有读出这段声音。')}
      };
      recorder.start();start=performance.now();last=0;
      show('recording','在听啦，现在说吧！',cancel+btn('finish','说好了','btn'));
      deadline=setTimeout(finish,6000);
    }catch(e){
      if(id!==epoch)return;
      fail(e.name==='NotAllowedError'?'没打开麦克风，也可以学节奏。':'暂时用不了麦克风，试试学节奏。');
    }
  }
  function play(){
    if(!phrase)return menu();
    release();const id=++epoch;
    try{
      audio();
      const {decoded,from,duration,volume}=phrase;
      const amp=ctx.createGain();amp.gain.value=volume;
      speaker=ctx.createBufferSource();speaker.buffer=decoded;speaker.playbackRate.value=1.34;
      speaker.connect(amp).connect(ctx.destination);
      speaker.onended=()=>{
        if(id!==epoch)return;
        release();roomSound.duck(.23);
        show('done','学得像不像？',btn('again','再听一次')+btn('record','再录一句','btn'));
      };
      roomSound.duck(.075);start=ctx.currentTime+.11;
      speaker.start(start,from,duration);
      show('speaking','换我来说啦！',btn('menu','停一下'));
    }catch{fail('声音没放出来，再试一下。')}
  }
  function beat(){
    epoch++;release();phrase=null;
    try{audio()}catch{return fail('这里暂时不能播放声音。')}
    show('beat','随便敲，停一下我就跟着唱。',btn('menu','‹','backBeat secondary')+
      ['喵','呜','咪'].map((label,i)=>btn(i,'<svg aria-hidden="true"><use href="#paw"/></svg>'+label,'noteKey')).join(''));
    keys.firstElementChild.setAttribute('aria-label','返回学说话');
  }
  function ring(n,response){
    const key=keys.querySelector('[data-echo="'+n+'"]');
    if(!key)return;
    key.classList.toggle('reply',response);key.classList.remove('sung');void key.offsetWidth;key.classList.add('sung');
    const tone=kittenNote(ctx,ctx.destination,n,ctx.currentTime+.005,response?.38:.28,response?.2:.15);
    tones.add(tone);tone.addEventListener('ended',()=>tones.delete(tone));
    if(response)pulse=ctx.currentTime;
  }
  function press(n){
    if(state!=='beat')return;
    audio();clearTimeout(deadline);
    if(!notes.length)start=ctx.currentTime;
    notes.push({t:ctx.currentTime-start,n});ring(n,false);
    info.textContent=notes.map(v=>['喵','呜','咪'][v.n]).join(' · ');
    deadline=setTimeout(()=>{
      playing=0;state='sing';start=ctx.currentTime+.08;
      until=start+notes.at(-1).t+.47;
      info.textContent='麦麦也会唱！';
      for(const b of keys.querySelectorAll('.noteKey'))b.disabled=true;
    },notes.length===7?250:775);
    if(notes.length===7)for(const b of keys.querySelectorAll('.noteKey'))b.disabled=true;
    wake();
  }
  const samples=new Float32Array(1024);
  function frame(){
    let listen=0,open=0;
    if(state==='recording'&&meter){
      meter.getFloatTimeDomainData(samples);let sum=0;
      for(const x of samples)sum+=x*x;
      level=Math.min(1,Math.sqrt(sum/samples.length)*11);
      listen=.83+level*.17;
      const ms=performance.now()-start;
      if(ms-last>=190){last=ms;info.textContent='正在听 · '+Math.min(ms/1000,6).toFixed(1)+' 秒'}
    }else if(state==='speaking'&&phrase){
      const {decoded,from,volume}=phrase;
      const pcm=decoded.getChannelData(0),k=Math.floor((from+1.34*(ctx.currentTime-start))*decoded.sampleRate);
      let sum=0;
      if(ctx.currentTime>=start)for(let j=0;j<720;j+=4){const v=pcm[k+j]||0;sum+=v*v}
      level=Math.min(1,Math.sqrt(sum/180)*5*volume);
      voice+= (level-voice)*(level>voice?.61:.23);open=voice;
    }else if(state==='beat')listen=.72;
    else if(state==='sing'){
      while(playing<notes.length&&ctx.currentTime>=start+notes[playing].t)ring(notes[playing++].n,true);
      open=playing?Math.max(0,Math.sin(Math.min(1,(ctx.currentTime-pulse)/.32)*Math.PI)):.02;
      if(ctx.currentTime>=until)beat();
    }
    if(!bars.hidden)bars.style.setProperty('--v',level.toFixed(2));
    return {listen,open};
  }
  toggle.addEventListener('click',()=>state?close():menu());
  keys.addEventListener('click',e=>{
    const choice=e.target.closest('[data-echo]')?.dataset.echo;
    if(choice==null)return;
    if(choice==='exit')close();
    else if(choice==='menu')menu();
    else if(choice==='beat')beat();
    else if(choice==='record')recordOne();
    else if(choice==='finish')finish();
    else if(choice==='again')play();
    else press(+choice);
  });
  return {frame,close,get active(){return !!state}};
}
