// 《晚风敲了两下门》由三段本地配乐和实时触发的短音效组成。
const roomSound = (() => {
  // 一次只保留当前段和下一段。音乐在用户打开声音后才载入。
  const tracks=/* SONGS */{};
  const cached=new Map();
  const mix={home:.55,sky:.64,night:.405};
  let ctx,bus,active,sceneName='home',ticket=0,filmTime=0;
  async function decode(name){
    let bytes;
    if(tracks[name]){
      const binary=atob(tracks[name]);
      const array=new Uint8Array(binary.length);
      for(let i=0;i<array.length;i++)array[i]=binary.charCodeAt(i);
      bytes=array.buffer;
    }else{
      const hosts=['https://gcore.jsdelivr.net/gh/gaowei90098-creator/maimai-welcome-home@3897a61ddcf1b1b37c12f810a5e9dd82ad9cb402/','https://cdn.jsdelivr.net/gh/gaowei90098-creator/maimai-welcome-home@3897a61ddcf1b1b37c12f810a5e9dd82ad9cb402/'];
      let response;
      for(const host of hosts){
        try{response=await fetch(host+'music/'+name+'.mp3');if(response.ok)break}catch{}
      }
      if(!response?.ok)throw Error('music '+(response?.status||'offline'));
      bytes=await response.arrayBuffer();
    }
    return ctx.decodeAudioData(bytes);
  }
  function get(name){
    if(!cached.has(name)){
      const promise=decode(name).catch(()=>{
        if(cached.get(name)===promise)cached.delete(name);
        return null;
      });
      cached.set(name,promise);
    }
    return cached.get(name);
  }
  function stop(fade=.44){
    if(!active)return;
    const {source,gain}=active,t=ctx.currentTime;
    active=null;
    gain.gain.cancelScheduledValues(t);
    gain.gain.setTargetAtTime(0,t,fade/6);
    source.stop(t+fade);
  }
  async function start(){
    const id=++ticket,name=sceneName;
    if(!bus)return;
    if(name==='sky'||active?.name==='sky')stop(.36);
    for(const key of cached.keys())if(key!==name)cached.delete(key);
    const buffer=await get(name);
    if(id!==ticket||!bus)return;
    stop();
    if(!buffer)return;
    const offset=name==='sky'?filmTime:0;
    if(offset>=buffer.duration-.05)return;
    const source=ctx.createBufferSource(),gain=ctx.createGain();
    source.buffer=buffer;source.loop=name!=='sky';
    source.connect(gain).connect(bus);
    const t=ctx.currentTime;
    gain.gain.value=0;
    gain.gain.setTargetAtTime(mix[name],t,name==='sky'?.048:.13);
    source.start(t,offset);
    active={source,gain,name};
    source.onended=()=>{source.disconnect();gain.disconnect();if(active?.source===source)active=null};
    // 烟花动画开始后，在后台准备读信段。
    if(name==='sky')get('night');
    else if(name==='home')get('sky');
  }
  function scene(name){
    if(name===sceneName){
      if(bus&&!active&&!cached.has(name))start();
      return;
    }
    sceneName=name;filmTime=0;
    if(bus)start();
  }
  const fx={
    bell:[79,86,88,83], tick:[74,79], tv:[62,69,74], found:[72,76,79,84],
    page:[76,72], bear:[67,74,76,79], bite:[64,76,65], stamp:[48,60,72],
    lights:[60,64,67,72,76,79,84], cat:[79,84,83], heart:[76,79,83],
    fireworks:[72,84,91,96,100]
  };
  function pluck(note,t,volume=.052,decay=1.25,bright=false,channel=bus){
    if(!note||!ctx||!bus)return;
    const gain=ctx.createGain(), voice=ctx.createOscillator();
    voice.type=bright?'triangle':'sine';
    voice.frequency.value=440*2**((note-69)/12);
    gain.gain.setValueAtTime(.00001,t);
    gain.gain.exponentialRampToValueAtTime(volume,t+.014);
    gain.gain.exponentialRampToValueAtTime(.00001,t+decay);
    voice.connect(gain).connect(channel);
    voice.start(t);voice.stop(t+decay+.03);
  }
  function play(name){
    if(!bus || document.hidden)return;
    resume();
    if(name==='boom'){
      const samples=ctx.createBuffer(1,Math.floor(ctx.sampleRate*1.5),ctx.sampleRate);
      const data=samples.getChannelData(0);
      let prev=0;
      for(let i=0;i<data.length;i++){
        const time=i/ctx.sampleRate;
        prev=.84*prev+.16*(Math.random()*2-1);
        data[i]=prev*Math.exp(-time*4.6)*.188+Math.sin(6.28*time*(92-time*42))*.067*Math.exp(-time*7);
      }
      const noise=ctx.createBufferSource();noise.buffer=samples;noise.connect(bus);noise.start();
      return;
    }
    if(name==='doorbell'){
      const start=ctx.currentTime+.01;
      [[83,0],[79,.43]].forEach(([key,delay])=>{
        pluck(key,start+delay,.079,2.12);
        pluck(key+12,start+delay,.018,.74);
        pluck(key+19,start+delay,.006,.31);
      });
      return;
    }
    if(name==='step'){
      pluck(44,ctx.currentTime+.01,.035,.13,true);
      pluck(63,ctx.currentTime+.013,.012,.07);
      return;
    }
    const notes=fx[name]||fx.tick;
    notes.forEach((n,i)=>pluck(n,ctx.currentTime+.01+i*(name==='bell'?.145:.083),name==='bell'?.035:.029,name==='bell'?2.5:1.1,name==='stamp'));
  }

  function level(n){
    if(!bus||document.hidden)return;
    const at=ctx.currentTime+.009;
    pluck([55,60,62,64,67,69,72,74,76,79,81,84,88][n],at,n===0?.017:.028,.81);
    if(n===12)[67,74,79].forEach((key,i)=>pluck(key,at+i*.086,.018,1.43));
  }
  function resume(){
    if(bus&&!document.hidden&&ctx.state!=='running')ctx.resume().catch(()=>{});
  }
  function toggle(){
    if(bus){
      ++ticket;stop(.16);cached.clear();
      const old=bus;bus=null;
      old.gain.setTargetAtTime(0,ctx.currentTime,.029);
      setTimeout(()=>{old.disconnect();if(!bus)ctx.suspend().catch(()=>{})},250);
      return false;
    }
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return false;
    ctx??=new Audio();
    bus=ctx.createGain();bus.connect(ctx.destination);
    resume();start();
    return true;
  }
  document.addEventListener('visibilitychange',()=>{
    if(!bus)return;
    if(document.hidden)ctx.suspend().catch(()=>{});else resume();
  });
  function duck(volume){
    if(bus)bus.gain.setTargetAtTime(volume,ctx.currentTime,.036);
  }
  function chirp(which){
    if(!bus||document.hidden)return;
    const t=ctx.currentTime+.004;
    if(which==='purr'){
      const osc=ctx.createOscillator(),amp=ctx.createGain();
      osc.frequency.value=68;osc.type='triangle';
      for(let i=0;i<19;i++){
        amp.gain.setValueAtTime(.001,t+.042*i);
        amp.gain.linearRampToValueAtTime(.066*Math.sin((i+1)*Math.PI/20),t+.042*i+.015);
        amp.gain.linearRampToValueAtTime(.001,t+.042*i+.041);
      }
      osc.connect(amp).connect(bus);osc.start(t);osc.stop(t+.8);
      osc.onended=()=>{osc.disconnect();amp.disconnect()};return;
    }
    const tune={head:[0],nose:[2,0],paw:[1,2],belly:[2,1,2]}[which]||[1];
    tune.forEach((key,i)=>kittenNote(ctx,bus,key,t+.15*i,.32,.095));
  }
  return {play,toggle,scene,level,resume,duck,chirp,frame(t){filmTime=t}};
})();
