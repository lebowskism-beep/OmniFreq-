const fs=require('node:fs');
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
