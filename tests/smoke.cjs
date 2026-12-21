const fs=require('node:fs');
const html=fs.readFileSync('index.html','utf8');
const ui=fs.readFileSync('src/live.js','utf8');
const bridge=fs.readFileSync('native/omnifreq_service.py','utf8');
const network=fs.readFileSync('src/network.js','utf8');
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
 ['network UI does not claim stream is connected',network.includes('OmniFreq stream adapter not connected yet')]
];
for(const [name,ok] of checks){console.log((ok?'PASS ':'FAIL ')+name);if(!ok)process.exitCode=1;}
