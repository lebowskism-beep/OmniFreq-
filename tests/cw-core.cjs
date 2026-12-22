const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const window={};
vm.runInNewContext(fs.readFileSync('src/cw-core.js','utf8'),{window});
const core=window.OmniFreqCWCore;
assert.equal(core.decodePattern('...'),'S');
assert.equal(core.decodePattern('---'),'O');
assert.equal(core.decodePattern('....-'),'4');
assert.equal(core.decodePattern('-----'),'0');
assert.equal(core.decodePattern('not-morse'),'�');
let now=0,output='';
const unit=60;
const decoder=core.createDecoder({wpm:20,onText:(ch,text)=>{output=text;}});
function mark(duration){decoder.setSignal(true,now);now+=duration;decoder.setSignal(false,now);}
function gap(units){now+=unit*units;decoder.flush(now);}
function letter(pattern){
 for(let i=0;i<pattern.length;i++){
  mark(pattern[i]==='.'?unit:unit*3);
  if(i<pattern.length-1)gap(1);
 }
 gap(3);
}
letter('...');letter('---');letter('...');
assert.equal(output,'SOS');
gap(7);
assert.equal(output,'SOS ');
decoder.reset();
assert.equal(decoder.text,'');
decoder.setWpm(10);
assert.equal(decoder.text,'');
console.log('PASS CW Morse lookup and timing decoder: SOS, word gap, reset and speed control');
