(() => {
'use strict';
const $=id=>document.getElementById(id);
const LOW={am:[-4900,4900],amn:[-2500,2500],usb:[300,2700],lsb:[-2700,-300],cw:[300,700],nbfm:[-6000,6000]};
let socket=null,audioContext=null,audioAnalyser=null,nextPlayAt=0,connected=false,audioReady=false,activeReceiver=null,lastKeepalive=0,audioRate=12000,muted=false,keepaliveTimer=null,connectTimer=null,activeMode='am';
const status=(title,detail,badge)=>{const t=$('remote-state-title'),d=$('remote-state-copy'),b=$('remote-state-badge');if(t)t.textContent=title;if(d)d.textContent=detail;if(b)b.textContent=badge;};
function secureSocketUrl(receiver){
 if(!receiver||!receiver.url||receiver.ext<=0||receiver.offline||receiver.flagged)throw new Error('Receiver is not eligible for external API access.');
 const u=new URL(receiver.url);
 if(!['http:','https:'].includes(u.protocol)||u.username||u.password||u.search||u.hash)throw new Error('Receiver URL is not a supported public endpoint.');
 const prefix=u.pathname.replace(/\/+$/,'');
 return 'wss://'+u.host+prefix+'/'+Date.now()+'/SND';
}
function send(command){if(!socket||socket.readyState!==WebSocket.OPEN)return false;socket.send(command);return true;}
function tune(){
 if(!connected)return;
 const mhz=Number($('remote-frequency').value),mode=$('remote-mode').value;activeMode=mode;
 if(!Number.isFinite(mhz)||mhz<=0||mhz>30000){status('Invalid frequency','Enter a valid frequency in MHz.','INPUT ERROR');return;}
 const cuts=LOW[mode]||LOW.am;
 send('SET mod='+mode+' low_cut='+cuts[0]+' high_cut='+cuts[1]+' freq='+(mhz*1000).toFixed(3));
 send('SET agc=1 hang=0 thresh=-100 slope=6 decay=1000 manGain=50');
 status(audioReady?'Receiving audio':'Receiver tuned; waiting for audio',activeReceiver.name+' · '+mhz.toFixed(3)+' MHz · '+mode.toUpperCase(),audioReady?'RECEIVING':'WAITING');
}
function playPcm(bytes,littleEndian){
 if(!audioContext||muted||!bytes.length)return;
 const count=Math.floor(bytes.length/2),view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),buffer=audioContext.createBuffer(1,count,audioRate),channel=buffer.getChannelData(0);
 for(let i=0;i<count;i++)channel[i]=view.getInt16(i*2,littleEndian)/32768;
 const source=audioContext.createBufferSource();source.buffer=buffer;source.connect(audioAnalyser||audioContext.destination);
 const now=audioContext.currentTime;if(nextPlayAt<now||nextPlayAt-now>0.6)nextPlayAt=now+0.04;
 source.start(nextPlayAt);nextPlayAt+=buffer.duration;
}
function handleBinary(buffer){
 const bytes=new Uint8Array(buffer),tag=String.fromCharCode(bytes[0],bytes[1],bytes[2]);
 if(tag==='MSG'){handleText(new TextDecoder().decode(bytes.subarray(4)));return;}
 if(tag!=='SND')return;
 const flags=bytes[3];
 if(flags&0x08){status('Stereo/IQ audio not supported','This first adapter supports mono demodulated audio only.','FORMAT UNSUPPORTED');return;}
 if(flags&0x10){status('Compressed audio not supported','The receiver sent ADPCM despite the uncompressed-audio request.','FORMAT UNSUPPORTED');return;}
 let offset,littleEndian,smeter;
 let rssi;
 if(bytes.length===1030){offset=6;littleEndian=true;rssi=new DataView(buffer).getInt16(4,false)/10;}
 else if(bytes.length>=10){offset=10;littleEndian=false;const smeter=new DataView(buffer).getUint16(8,false);rssi=0.1*smeter-127;}
 else return;
 const meter=$('remote-s-meter');if(meter)meter.textContent=rssi.toFixed(1)+' dBm RSSI';
 if(offset>=bytes.length)return;
 if(!audioReady){audioReady=true;status('Receiving live audio',activeReceiver.name+' · '+audioRate+' samples/sec · browser playback active','RECEIVING');}
 playPcm(bytes.subarray(offset),littleEndian);
}
function handleText(data){
 for(const part of data.split(/\s+/)){
  const ix=part.indexOf('=');if(ix<0)continue;
  const key=part.slice(0,ix),value=part.slice(ix+1);
  if(key==='sample_rate'){
   tune();
  }else if(key==='audio_rate'){
   const rate=Number(value);
   if(Number.isFinite(rate)&&rate>=8000&&rate<=48000){audioRate=rate;send('SET AR OK in='+Math.round(rate)+' out=44100');}
  }else if(key==='too_busy')status('Receiver is full','The operator has no external receiver channel available right now.','BUSY');
  else if(key==='badp'&&value!=='0')status('Receiver refused the connection','The receiver rejected the external API session or its access credentials.','DENIED');
  else if(key==='down')status('Receiver unavailable','The receiver reports that it is down.','OFFLINE');
  else if(key==='redirect')status('Receiver redirected the session','This station requires a redirect-aware connection, which is not yet implemented.','REDIRECT');
 }
}
function handleMessage(data){if(typeof data!=='string'){if(data instanceof ArrayBuffer)handleBinary(data);return;}handleText(data);}
async function connect(receiver){
 disconnect(false);
 let url;try{url=secureSocketUrl(receiver);}catch(e){status('Cannot connect',e.message,'BLOCKED');return;}
 activeReceiver=receiver;audioReady=false;audioRate=12000;
 status('Testing secure receiver connection','Attempting WSS directly to '+receiver.host+'. The receiver URL path is preserved; no proxy or insecure fallback is used.','CONNECTING');
 try{
  audioContext=audioContext||new(window.AudioContext||window.webkitAudioContext)();await audioContext.resume();if(!audioAnalyser){audioAnalyser=audioContext.createAnalyser();audioAnalyser.fftSize=2048;audioAnalyser.smoothingTimeConstant=0;audioAnalyser.connect(audioContext.destination);}
  const ws=new WebSocket(url);socket=ws;ws.binaryType='arraybuffer';
  ws.onopen=()=>{
   if(socket!==ws)return;
   connected=true;nextPlayAt=audioContext.currentTime;
   send('SET auth t=kiwi p=#');send('SET ident_user=OmniFreq');send('SET compression=0');send('SERVER DE CLIENT OmniFreq SND');
   keepaliveTimer=setInterval(()=>{if(socket===ws)send('SET keepalive');},1000);
   connectTimer=setTimeout(()=>{if(socket===ws&&!audioReady)status('Connected, no audio yet','The secure socket opened, but no SND audio frame arrived. The receiver may be busy, incompatible, or still initializing.','NO AUDIO');},12000);
   status('Secure socket open','Waiting for KiwiSDR authorization, sample-rate and audio initialization messages.','HANDSHAKE');
  };
  ws.onmessage=e=>{if(socket===ws)handleMessage(e.data);};
  ws.onerror=()=>{if(socket===ws)status('Secure connection failed','The receiver may not offer WSS on this path or may reject browser-origin connections. Try its website directly.','WSS ERROR');};
  ws.onclose=e=>{if(socket!==ws)return;connected=false;audioReady=false;socket=null;if(keepaliveTimer)clearInterval(keepaliveTimer);if(connectTimer)clearTimeout(connectTimer);keepaliveTimer=connectTimer=null;status('Receiver disconnected','WebSocket closed ('+e.code+').','DISCONNECTED');};
 }catch(e){connected=false;status('Audio initialization failed',e.message,'ERROR');}
}
function disconnect(update=true){
 connected=false;audioReady=false;nextPlayAt=0;
 if(keepaliveTimer)clearInterval(keepaliveTimer);if(connectTimer)clearTimeout(connectTimer);keepaliveTimer=connectTimer=null;
 if(socket){const old=socket;socket=null;try{old.close(1000,'User disconnected');}catch{}}
 if(update)status('Disconnected','Select a permitted receiver from the directory to start a remote audio session.','STOPPED');
}
function setMuted(value){muted=Boolean(value);const b=$('remote-mute');if(b)b.textContent=muted?'Unmute audio':'Mute audio';}
$('remote-tune').addEventListener('click',tune);$('remote-stop').addEventListener('click',()=>disconnect(true));$('remote-mute').addEventListener('click',()=>setMuted(!muted));
window.OmniFreqKiwi=Object.freeze({connect,disconnect,tune,get connected(){return connected;},get audioReady(){return audioReady;},get mode(){return activeMode;},getAnalyser(){return audioAnalyser;}});
})();