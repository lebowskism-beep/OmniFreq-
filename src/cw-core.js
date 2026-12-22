(function(root){
'use strict';
const MORSE={
'.-':'A','-...':'B','-.-.':'C','-..':'D','.':'E','..-.':'F','--.':'G','....':'H','..':'I',
'.---':'J','-.-':'K','.-..':'L','--':'M','-.':'N','---':'O','.--.':'P','--.-':'Q','.-.':'R',
'...':'S','-':'T','..-':'U','...-':'V','.--':'W','-..-':'X','-.--':'Y','--..':'Z',
'-----':'0','.----':'1','..---':'2','...--':'3','....-':'4','.....':'5','-....':'6',
'--...':'7','---..':'8','----.':'9','.-.-.-':'.','--..--':',','..--..':'?','.-.-.':'+',
'-....-':'-','-..-.':'/','-.--.':'(','-.--.-':')','.-..-.':'"','---...':':','-.-.-.':';',
'-...-':'=','.-.-.':'+','.--.-.':'@'
};
function decodePattern(pattern){return MORSE[pattern]||'�';}
function createDecoder(options){
 options=options||{};
 let wpm=Math.max(5,Math.min(45,Number(options.wpm)||18));
 let pattern='',signal=false,lastEdge=null,letterDone=false,wordDone=false,text='';
 const onText=typeof options.onText==='function'?options.onText:function(){};
 const unit=()=>1200/wpm;
 function emitLetter(){
  if(pattern){const ch=decodePattern(pattern);text+=ch;onText(ch,text);pattern='';}
  letterDone=true;
 }
 function emitSpace(){if(text&&text[text.length-1]!==' '){text+=' ';onText(' ',text);}wordDone=true;}
 function setSignal(on,now){
  now=Number(now);
  if(!Number.isFinite(now))return;
  if(on===signal){if(!on)flush(now);return;}
  const duration=lastEdge===null?0:Math.max(0,now-lastEdge);
  if(signal){pattern+=duration<unit()*2?'.':'-';}
  else{
   if(pattern&&!letterDone&&duration>=unit()*2.2)emitLetter();
   if(letterDone&&!wordDone&&duration>=unit()*5.5)emitSpace();
  }
  signal=Boolean(on);lastEdge=now;
  if(signal){letterDone=false;wordDone=false;}
 }
 function flush(now){
  if(signal||lastEdge===null)return;
  const gap=Math.max(0,Number(now)-lastEdge);
  if(pattern&&!letterDone&&gap>=unit()*2.2)emitLetter();
  if(letterDone&&!wordDone&&gap>=unit()*5.5)emitSpace();
 }
 function reset(){pattern='';signal=false;lastEdge=null;letterDone=false;wordDone=false;text='';}
 return {setSignal,flush,reset,setWpm(value){wpm=Math.max(5,Math.min(45,Number(value)||18));},get text(){return text;},get pattern(){return pattern;}};
}
root.OmniFreqCWCore=Object.freeze({createDecoder,decodePattern});
})(window);
