(() => {
'use strict';
const $=id=>document.getElementById(id);
const analyser=()=>window.OmniFreqKiwi&&window.OmniFreqKiwi.getAnalyser();
let running=false,timer=0,decoder=null,data=null,lastSignal=false,lastStatus=0,toneGate=null;

function setState(title,badge){$('cw-state').textContent=badge;$('cw-signal').textContent=title;}
function windowSizeForWpm(wpm){return wpm>=30?256:wpm>=16?512:1024;}
function configureWindow(){const a=analyser();if(!a)return;if(a.fftSize!==windowSizeForWpm(Number($('cw-wpm').value))){if(lastSignal&&decoder)decoder.setSignal(false,performance.now());lastSignal=false;a.fftSize=windowSizeForWpm(Number($('cw-wpm').value));data=new Float32Array(a.fftSize);}}
function appendText(ch,all){
 $('cw-output').textContent=all||'';
 $('cw-output').scrollTop=$('cw-output').scrollHeight;
}
function sample(){
 if(!running)return;
 const kiwi=window.OmniFreqKiwi;
 if(!kiwi||!kiwi.connected||!kiwi.audioReady){stop();setState('RECEIVER AUDIO STOPPED','NO AUDIO');return;}
 if(kiwi.mode!=='cw'||$('remote-mode').value!=='cw'){stop();setState('SELECT CW MODE FIRST','WRONG MODE');return;}
 const a=analyser();
 if(!a){stop();setState('NO AUDIO TAP','UNAVAILABLE');return;}
 a.getFloatTimeDomainData(data);
 const ratio=window.OmniFreqCWCore.goertzelRatio(data,a.context.sampleRate,Number($('cw-tone').value));
 toneGate.setThreshold(Number($('cw-threshold').value));const on=toneGate.update(ratio),now=performance.now();
 if(on!==lastSignal){decoder.setSignal(on,now);lastSignal=on;}
 else decoder.flush(now);
 $('cw-signal').textContent=on?'TONE':'SILENCE';
 $('cw-level').textContent='Tone ratio '+ratio.toFixed(2);
 if(now-lastStatus>250){lastStatus=now;setState(on?'Tone detected':'Listening for CW','RUNNING');}
 timer=setTimeout(sample,10);
}
function start(){
 if(running)return;
 if(!window.OmniFreqKiwi||!window.OmniFreqKiwi.connected||!window.OmniFreqKiwi.audioReady){setState('START LIVE RECEIVER AUDIO FIRST','NO AUDIO');return;}
 if(window.OmniFreqKiwi.mode!=='cw'||$('remote-mode').value!=='cw'){setState('SELECT CW MODE AND APPLY TUNING FIRST','WRONG MODE');return;}
 const a=analyser();if(!a){setState('AUDIO ANALYZER NOT READY','UNAVAILABLE');return;}
 configureWindow();data=new Float32Array(a.fftSize);toneGate=window.OmniFreqCWCore.createToneGate(Number($('cw-threshold').value));decoder=window.OmniFreqCWCore.createDecoder({wpm:Number($('cw-wpm').value),onText:appendText});
 running=true;lastSignal=false;lastStatus=0;
 $('cw-start').disabled=true;$('cw-stop').disabled=false;setState('Listening for CW','RUNNING');sample();
}
function stop(){
 running=false;if(timer)clearTimeout(timer);timer=0;lastSignal=false;if(toneGate)toneGate.reset();
 if($('cw-start'))$('cw-start').disabled=false;if($('cw-stop'))$('cw-stop').disabled=true;
 if(decoder)decoder.flush(performance.now());setState('Decoder stopped','STOPPED');
}
$('cw-start').addEventListener('click',start);
$('cw-stop').addEventListener('click',stop);
$('cw-clear').addEventListener('click',()=>{if(decoder)decoder.reset();$('cw-output').textContent='';});
$('cw-wpm').addEventListener('input',()=>{$('cw-wpm-value').textContent=$('cw-wpm').value+' WPM';if(decoder)decoder.setWpm($('cw-wpm').value);if(running)configureWindow();});
$('cw-tone').addEventListener('input',()=>$('cw-tone-value').textContent=$('cw-tone').value+' Hz');
$('cw-threshold').addEventListener('input',()=>$('cw-threshold-value').textContent=Number($('cw-threshold').value).toFixed(2));
window.OmniFreqCW=Object.freeze({start,stop,get running(){return running;}});
})();
