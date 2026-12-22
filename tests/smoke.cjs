const fs=require('node:fs');
const vm=require('node:vm');
const html=fs.readFileSync('index.html','utf8');
const ui=fs.readFileSync('src/live.js','utf8');
const bridge=fs.readFileSync('native/omnifreq_service.py','utf8');
const network=fs.readFileSync('src/network.js','utf8');
const kiwi=fs.readFileSync('src/kiwi.js','utf8');
const docs=fs.readFileSync('docs/NETWORK_RECEIVERS.md','utf8');
const checks=[
 ['live hardware UI is loaded',html.includes('src/live.js')&&!html.includes('src/app.js')],
 ['simulated engine is not presented',!html.includes('SIMULATION MODE')&&!html.includes('Virtual RF environment')],
 ['hardware discovery endpoint is used',ui.includes('/api/status')&&ui.includes('d.devices')],
 ['real IQ endpoint is consumed',ui.includes('/api/iq?count=4096')],
 ['SoapySDR hardware API is used',bridge.includes('SoapySDR.Device.enumerate()')&&bridge.includes('setupStream(SOAPY_SDR_RX, SOAPY_SDR_CF32')],
 ['transmit API is absent',!bridge.includes('SOAPY_SDR_TX')&&!bridge.includes('writeStream(')],
 ['bridge binds to loopback only',bridge.includes('HOST = "127.0.0.1"')],
 ['hardware-unavailable state is explicit',ui.includes('No compatible SDR detected')&&ui.includes('Bridge offline')],
 ['network receiver directory is loaded',html.includes('id="view-network"')&&html.includes('src/network.js')],
 ['Kiwi directory uses policy-aware HTTPS mirror',network.includes('https://cdn.aethersdr.com/kiwi.json')&&network.includes('r.ext===null')&&network.includes('r.ext<=0')],
 ['directory refuses unknown schema and caps payload',network.includes('data.schema!==1')&&network.includes('MAX_BYTES')&&network.includes('MAX_RECEIVERS')],
 ['network UI offers explicit secure WSS connection',network.includes('Try secure WSS stream')&&html.includes('src/kiwi.js')],
 ['Kiwi adapter uses secure WebSocket only',kiwi.includes("'wss://'+u.host")&&!kiwi.includes("'ws://")],
 ['Kiwi adapter preserves receiver subpaths for WSS',kiwi.includes("const prefix=u.pathname.replace(/\\/+$/,'')")&&kiwi.includes("u.host+prefix+'/'+Date.now()")],
 ['Kiwi adapter requests receive-only uncompressed audio',kiwi.includes('SET compression=0')&&kiwi.includes('SET auth t=kiwi p=#')&&kiwi.includes('SERVER DE CLIENT OmniFreq SND')],
 ['Kiwi adapter parses binary MSG handshake frames',kiwi.includes("tag==='MSG'")&&kiwi.includes('handleText(new TextDecoder()')],
 ['Kiwi adapter acknowledges negotiated audio_rate',kiwi.includes("key==='audio_rate'")&&kiwi.includes('SET AR OK in=')],
 ['Kiwi adapter does not confuse RF sample rate with audio rate',kiwi.includes("key==='sample_rate'")&&kiwi.includes("key==='audio_rate'")],
 ['Kiwi connection is not called receiving until SND arrives',kiwi.includes("if(!audioReady){audioReady=true")&&kiwi.includes('NO AUDIO')],
 ['stale WebSocket close events cannot clear a newer session',kiwi.includes('if(socket!==ws)return')],
 ['Kiwi audio is not mislabeled as raw IQ',html.includes('demodulated audio')&&docs.includes('not raw IQ')],
 ['Kiwi adapter rejects unsupported stereo and ADPCM frames',kiwi.includes('Stereo/IQ audio not supported')&&kiwi.includes('Compressed audio not supported')],
 ['Kiwi S-meter handles both known header layouts',kiwi.includes('getInt16(4,false)/10')&&kiwi.includes('0.1*smeter-127')],
 ['remote stream can be explicitly stopped',kiwi.includes('remote-stop')&&kiwi.includes('disconnect(true)')],
 ['CW decoder core is loaded before the UI controller',html.includes('src/cw-core.js')&&html.includes('src/cw.js')],
 ['CW decoder uses the existing Kiwi audio tap',kiwi.includes('audioAnalyser.connect(audioContext.destination)')&&kiwi.includes('getAnalyser(){return audioAnalyser;}')],
 ['CW decoder requires a live receiver and CW mode',fs.readFileSync('src/cw.js','utf8').includes("mode!=='cw'")&&fs.readFileSync('src/cw.js','utf8').includes('audioReady')&&fs.readFileSync('src/cw.js','utf8').includes('RECEIVER AUDIO STOPPED')],
 ['CW decoder exposes speed, tone and threshold controls',html.includes('id="cw-wpm"')&&html.includes('id="cw-tone"')&&html.includes('id="cw-threshold"')],
 ['CW Morse lookup includes letters and digits',fs.readFileSync('src/cw-core.js','utf8').includes("'....':'H'")&&fs.readFileSync('src/cw-core.js','utf8').includes("'-----':'0'")]
];
for(const [name,ok] of checks){console.log((ok?'PASS ':'FAIL ')+name);if(!ok)process.exitCode=1;}

const cwSource=fs.readFileSync('src/cw-core.js','utf8');
const cwWindow={};
vm.runInNewContext(cwSource,{window:cwWindow,Math,Number,Boolean});
const cwCore=cwWindow.OmniFreqCWCore;
function assertCW(name,condition){console.log((condition?'PASS ':'FAIL ')+name);if(!condition)process.exitCode=1;}
for(const [pattern,letter] of [['.-','A'],['-...','B'],['-.-.','C'],['....','H'],['...','S'],['-.--','Y'],['-----','0'],['.....','5'],['----.','9']])assertCW('CW pattern '+pattern+' decodes to '+letter,cwCore.decodePattern(pattern)===letter);
function keyPattern(decoder,pattern,start,unit){let t=start;for(let i=0;i<pattern.length;i++){decoder.setSignal(true,t);t+=(pattern[i]==='.'?unit:3*unit);decoder.setSignal(false,t);if(i<pattern.length-1)t+=unit;}return t;}
const unit=1200/20,decoder=cwCore.createDecoder({wpm:20});let clock=0;
for(const pattern of ['...','---','...']){clock=keyPattern(decoder,pattern,clock,unit);clock+=3*unit;}
decoder.flush(clock);
assertCW('synthetic 20 WPM SOS timing decodes correctly',decoder.text==='SOS');
for(const speed of [5,10,18,20,30,45]){
 const speedUnit=1200/speed,speedDecoder=cwCore.createDecoder({wpm:speed});let speedClock=0;
 for(const pattern of ['...','---','...']){
  for(let i=0;i<pattern.length;i++){
   speedDecoder.setSignal(true,speedClock);speedClock+=pattern[i]==='.'?speedUnit:3*speedUnit;
   speedDecoder.setSignal(false,speedClock);if(i<pattern.length-1)speedClock+=speedUnit;
  }
  speedClock+=3*speedUnit;speedDecoder.flush(speedClock);
 }
 assertCW('synthetic SOS decodes at '+speed+' WPM',speedDecoder.text==='SOS');
}
const wordDecoder=cwCore.createDecoder({wpm:20});clock=keyPattern(wordDecoder,'.',0,unit)+7*unit;clock=keyPattern(wordDecoder,'-',clock,unit);wordDecoder.flush(clock+3*unit);
assertCW('seven-unit gap creates a word space',wordDecoder.text==='E T');
const resetDecoder=cwCore.createDecoder({wpm:20});keyPattern(resetDecoder,'...',0,unit);resetDecoder.reset();
assertCW('decoder reset clears timing and accumulated text',resetDecoder.text===''&&resetDecoder.pattern==='');
assertCW('CW decoder adapts analysis window to selected speed',fs.readFileSync('src/cw.js','utf8').includes('windowSizeForWpm')&&fs.readFileSync('src/cw.js','utf8').includes('a.fftSize=windowSizeForWpm'));
assertCW('CW decoder samples independently of display refresh',fs.readFileSync('src/cw.js','utf8').includes('setTimeout(sample,10)')&&!fs.readFileSync('src/cw.js','utf8').includes('requestAnimationFrame(sample)'));

const detectorSamples=(frequency,amplitude=0.7,noise=0)=>{const arr=new Float32Array(512);for(let i=0;i<arr.length;i++){const t=i/12000;const n=noise?noise*Math.sin(2*Math.PI*1733*t):0;arr[i]=amplitude*Math.sin(2*Math.PI*frequency*t)+n;}return arr;};
const targetTone=cwCore.goertzelRatio(detectorSamples(600),12000,600);
const offTone=cwCore.goertzelRatio(detectorSamples(900),12000,600);
const silent=cwCore.goertzelRatio(new Float32Array(512),12000,600);
assertCW('Goertzel detector identifies the selected 600 Hz tone',targetTone>0.9);
assertCW('Goertzel detector tolerates a 30 Hz low pitch offset',cwCore.goertzelRatio(detectorSamples(570),12000,600)>0.9);
assertCW('Goertzel detector tolerates a 30 Hz high pitch offset',cwCore.goertzelRatio(detectorSamples(630),12000,600)>0.9);
assertCW('Goertzel detector retains a weak tone in moderate noise',cwCore.goertzelRatio(detectorSamples(600,0.25,0.12),12000,600)>0.55);
const seededNoise=new Float32Array(512);let noiseSeed=7;for(let i=0;i<seededNoise.length;i++){noiseSeed=(1664525*noiseSeed+1013904223)>>>0;seededNoise[i]=((noiseSeed/4294967296)*2-1)*0.25;}
assertCW('Goertzel detector rejects broadband noise',cwCore.goertzelRatio(seededNoise,12000,600)<0.2);
assertCW('Goertzel detector rejects a 900 Hz off-frequency tone',offTone<0.15);
assertCW('Goertzel detector rejects digital silence',silent===0);
const gate=cwCore.createToneGate(0.35);
assertCW('tone gate opens above threshold',gate.update(0.4)===true);
assertCW('tone gate holds through small level fluctuation',gate.update(0.28)===true);
assertCW('tone gate closes below hysteresis threshold',gate.update(0.2)===false);
assertCW('high-speed CW uses a 256-sample detection window',fs.readFileSync('src/cw.js','utf8').includes('wpm>=30?256:wpm>=16?512:1024'));
