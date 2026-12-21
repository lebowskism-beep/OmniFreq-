const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync('index.html', 'utf8');
const app = fs.readFileSync('src/app.js', 'utf8');
const ids = [...html.matchAll(/id="([^"]+)"/g)].map(m => m[1]);
const elements = new Map();
function makeElement(id='') {
  const handlers = {};
  const el = {
    id, value: '', textContent: '', innerHTML: '', style: {}, dataset: {}, children: [],
    clientWidth: 600, clientHeight: 220, width: 0, height: 0,
    handlers,
    classList: { add(){}, remove(){}, toggle(){} },
    addEventListener(type, fn){ handlers[type] = fn; },
    appendChild(child){ this.children.push(child); },
    getBoundingClientRect(){ return {width:this.clientWidth,height:this.clientHeight}; },
    getContext(){ return context; },
    showModal(){}, close(){}, click(){ if(handlers.click) handlers.click({target:this}); }
  };
  return el;
}
const context = new Proxy({
  createLinearGradient(){ return {addColorStop(){}}; },
  createImageData(w,h){ return {data:new Uint8ClampedArray(w*h*4)}; }
}, {get(o,k){ if(k in o)return o[k]; return ()=>{}; },set(o,k,v){o[k]=v;return true;}});
for(const id of ids) elements.set(id, makeElement(id));
for(const [id,val] of [['frequency','100.100'],['sample-rate','2.4'],['bandwidth','180'],['gain','24'],['modulation','WFM'],['squelch','12'],['antenna-freq','145.5'],['link-freq','145.5'],['link-distance','10']]) elements.get(id).value=val;
const navItems=['receiver','hardware','explorer','satellite','aviation','maritime','sensors','rf-lab','recordings','plugins'].map(view=>{const e=makeElement();e.dataset.view=view;return e;});
const views=['receiver','hardware','explorer','satellite','aviation','maritime','sensors','rf-lab','recordings','plugins'].map(view=>{const e=makeElement('view-'+view);return e;});
const audioLevel=makeElement();
const document={
  getElementById(id){ if(!elements.has(id)) elements.set(id,makeElement(id)); return elements.get(id); },
  querySelectorAll(selector){ if(selector==='.nav-item')return navItems;if(selector==='.view')return views;return []; },
  querySelector(selector){ if(selector==='.audio-level')return audioLevel;const m=selector.match(/data-view="([^"]+)"/);return m?navItems.find(n=>n.dataset.view===m[1])||null:null; },
  createElement(){return makeElement();}
};
const window={devicePixelRatio:1,addEventListener(){},location:{hash:''}};
const sandbox={document,window,location:{hash:''},Math,Float32Array,Float64Array,Uint8Array,Uint8ClampedArray,ArrayBuffer,DataView,Blob,URL:{createObjectURL(){return 'blob:test';},revokeObjectURL(){}},setTimeout(){return 1;},clearTimeout(){},setInterval(){return 1;},clearInterval(){},requestAnimationFrame(){return 1;},cancelAnimationFrame(){},console};
vm.runInNewContext(app,sandbox,{timeout:5000});
if(elements.get('status-frequency').textContent!=='100.100 MHz') throw new Error('Initial frequency state failed');
if(elements.get('wavelength').textContent!=='2.060 m') throw new Error('Antenna calculator failed');
if(!elements.get('pathloss').textContent.endsWith('dB')) throw new Error('Path-loss calculator failed');
elements.get('frequency').value='101.250';elements.get('frequency').handlers.change({target:elements.get('frequency')});
if(elements.get('status-frequency').textContent!=='101.250 MHz') throw new Error('Frequency tuning failed');
elements.get('run-btn').click();
if(elements.get('stream-status').textContent!=='RUNNING') throw new Error('Receiver start failed');
elements.get('run-btn').click();
if(elements.get('stream-status').textContent!=='STOPPED') throw new Error('Receiver stop failed');
if(!html.includes('Native hardware service not installed')) throw new Error('Hardware capability disclaimer missing');
console.log('OMNIFREQ smoke tests passed: initialization, frequency tuning, receiver start/stop, antenna calculation, path-loss calculation, hardware-state disclosure.');
