(() => {
'use strict';
const DIRECTORY='https://cdn.aethersdr.com/kiwi.json';
const CACHE_MS=30*60*1000;
const MAX_BYTES=32*1024*1024;
const MAX_RECEIVERS=20000;
const $=id=>document.getElementById(id);
let receivers=[], hidden={disabled:0,unknown:0,offline:0,flagged:0}, fetchedAt=null, lastFetch=0, loading=false;
const state=(title,copy,badge)=>{ $('network-state-title').textContent=title; $('network-state-copy').textContent=copy; $('network-state-badge').textContent=badge; };
function safeReceiver(raw){
 if(!raw||typeof raw!=='object'||typeof raw.url!=='string')return null;
 let url; try{url=new URL(raw.url);}catch{return null;}
 if(!['http:','https:'].includes(url.protocol)||!url.hostname)return null;
 const ext=Number.isFinite(raw.ext_api)?raw.ext_api:null;
 const users=Number.isFinite(raw.users)?Math.max(0,raw.users):null;
 const max=Number.isFinite(raw.users_max)?Math.max(0,raw.users_max):null;
 return {id:String(raw.id||url.host),name:String(raw.name||'Unnamed KiwiSDR').slice(0,512),location:String(raw.loc||'Location not published').slice(0,512),url:url.href,host:url.host,grid:String(raw.grid||''),antenna:String(raw.antenna||''),hardware:String(raw.sdr_hw||''),users,max,ext,offline:raw.offline===true||raw.offline==='yes'||raw.offline==='true',flagged:raw.flagged===true||raw.flagged==='yes'||raw.flagged==='true',bands:Array.isArray(raw.bands)&&raw.bands.length===2?raw.bands:null,snr:Array.isArray(raw.snr)?raw.snr:null,gps:Array.isArray(raw.gps)?raw.gps:null};
}
function classify(r){return r.ext===null?'unknown':r.ext<=0?'disabled':r.max!==null&&r.ext<r.max?'limited':'open';}
async function loadDirectory(force=false){
 if(loading)return; if(!force&&receivers.length&&Date.now()-lastFetch<CACHE_MS){render();return;}
 loading=true;state('Loading public KiwiSDR directory','Fetching the HTTPS mirror. This list is cached for 30 minutes.','LOADING');
 try{
  const response=await fetch(DIRECTORY,{cache:force?'reload':'default',headers:{Accept:'application/json'}});
  if(!response.ok)throw new Error('Directory returned HTTP '+response.status);
  const length=Number(response.headers.get('content-length')||0);if(length>MAX_BYTES)throw new Error('Directory response exceeds the 32 MB safety limit.');
  const buffer=await response.arrayBuffer();if(buffer.byteLength>MAX_BYTES)throw new Error('Directory response exceeds the 32 MB safety limit.');
  const data=JSON.parse(new TextDecoder().decode(buffer));
  if(!data||Array.isArray(data)||data.schema!==1||!Array.isArray(data.receivers))throw new Error('Unsupported or malformed directory schema. No fallback scraping will be attempted.');
  if(data.receivers.length>MAX_RECEIVERS)throw new Error('Directory exceeds the 20,000 receiver safety limit.');
  const parsed=data.receivers.map(safeReceiver).filter(Boolean);
  hidden={disabled:0,unknown:0,offline:0,flagged:0};
  const eligible=[];
  for(const r of parsed){
   if(r.flagged){hidden.flagged++;continue;}
   if(r.offline){hidden.offline++;continue;}
   if(r.ext===null){hidden.unknown++;continue;}
   if(r.ext<=0){hidden.disabled++;continue;}
   eligible.push(r);
  }
  receivers=eligible;fetchedAt=typeof data.fetched_at==='string'?data.fetched_at:null;lastFetch=Date.now();
  state('Public KiwiSDR directory loaded',receivers.length+' receivers permit external API connections. Stations with disabled, unpublished or flagged policy are hidden.','ONLINE');
  render();
 }catch(error){
  state(receivers.length?'Showing last available directory':'Directory unavailable',error.message+' Check the mirror status page before retrying.','ERROR');
  if(!receivers.length)$('network-directory').innerHTML='<div class="empty-workspace"><div class="orbit-art">⌁</div><h2>Directory unavailable</h2><p></p><a href="https://kiwi-status.aethersdr.com/" target="_blank" rel="noopener noreferrer">Check directory mirror status</a></div>';
  const p=$('network-directory').querySelector('.empty-workspace p');if(p)p.textContent=error.message;
 }finally{loading=false;}
}
function render(){
 const root=$('network-directory'),query=($('network-filter').value||'').trim().toLowerCase();
 const filtered=receivers.filter(r=>[r.name,r.location,r.host,r.grid,r.antenna].join(' ').toLowerCase().includes(query));
 $('network-count').textContent=filtered.length+' of '+receivers.length+' available';
 $('network-hidden').textContent=(hidden.disabled+hidden.unknown+hidden.offline+hidden.flagged)+' hidden by policy/status';
 root.replaceChildren();
 if(!filtered.length){const empty=document.createElement('div');empty.className='empty-workspace';const h=document.createElement('h2');h.textContent=receivers.length?'No matching receivers':'No eligible receivers published';const p=document.createElement('p');p.textContent=receivers.length?'Try a different location, host or receiver name.':'The directory contains no receiver currently eligible for external API access.';empty.append(h,p);root.append(empty);return;}
 for(const r of filtered.slice(0,250)){
  const card=document.createElement('article');card.className='network-card';
  const head=document.createElement('div');head.className='network-card-head';
  const title=document.createElement('strong');title.textContent=r.name;
  const policy=document.createElement('span');policy.className='state-badge';policy.textContent=classify(r)==='limited'?'API LIMITED':'API OPEN';head.append(title,policy);
  const location=document.createElement('p');location.className='network-location';location.textContent=r.location+(r.grid?' · '+r.grid:'');
  const meta=document.createElement('div');meta.className='network-meta';
  const usage=document.createElement('span');usage.textContent=r.users!==null&&r.max!==null?'Channels '+r.users+'/'+r.max:'Channel usage unpublished';
  const host=document.createElement('span');host.textContent=r.host;
  const band=document.createElement('span');band.textContent=r.bands?'Coverage '+(r.bands[0]/1e6).toFixed(2)+'–'+(r.bands[1]/1e6).toFixed(2)+' MHz':'Coverage not published';
  meta.append(usage,host,band);
  const actions=document.createElement('div');actions.className='network-actions';
  const open=document.createElement('a');open.className='button subtle';open.href=r.url;open.target='_blank';open.rel='noopener noreferrer';open.textContent='Open receiver website';
  const connect=document.createElement('button');connect.type='button';connect.className='button primary';connect.textContent='Try secure WSS stream';connect.addEventListener('click',()=>window.OmniFreqKiwi.connect(r));const note=document.createElement('span');note.textContent='Direct WSS only; HTTP-only stations open externally.';actions.append(open,connect,note);
  card.append(head,location,meta);if(r.antenna){const antenna=document.createElement('p');antenna.className='network-antenna';antenna.textContent='Antenna: '+r.antenna;card.append(antenna);}card.append(actions);root.append(card);
 }
 if(filtered.length>250){const note=document.createElement('p');note.className='footnote';note.textContent='Showing first 250 matches. Refine the filter to narrow the list.';root.append(note);}
 if(fetchedAt){const age=Math.floor((Date.now()-Date.parse(fetchedAt))/60000);if(Number.isFinite(age)&&age>360)$('network-state-copy').textContent+=' Directory mirror data is approximately '+age+' minutes old; age is advisory.';}
}
$('network-refresh').addEventListener('click',()=>loadDirectory(true));
$('network-filter').addEventListener('input',render);
$('quick-graz-connect').addEventListener('click',()=>{
 $('remote-frequency').value='7.020';
 $('remote-mode').value='cw';
 $('network-filter').value='Graz';
 render();
 const receiver=receivers.find(r=>r.host.toLowerCase()==='websdr.iks.tugraz.at');
 if(receiver){
  window.OmniFreqKiwi.connect(receiver);
  document.querySelector('.remote-player').scrollIntoView({behavior:'smooth',block:'start'});
 }else{
  state('Looking for the Graz receiver','The directory does not currently list the known Graz host as eligible for direct API access. Showing Graz matches below; choose an available receiver or open its website.','NOT FOUND');
  $('network-directory').scrollIntoView({behavior:'smooth',block:'start'});
 }
});
window.OmniFreqReceivers=Object.freeze({
 providers:Object.freeze([
  Object.freeze({id:'kiwisdr',label:'KiwiSDR',capabilities:['audio','s-meter'],connection:'secure-websocket-only',status:'adapter-implemented-audio'}),
  Object.freeze({id:'web888',label:'Web-888',capabilities:['audio','s-meter'],connection:'secure-kiwisdr-compatible-websocket',status:'adapter-implemented-audio'}),
  Object.freeze({id:'openwebrx-iq',label:'OpenWebRX IQ',capabilities:['raw-iq'],connection:'operator-enabled-rtl-tcp',status:'planned'}),
  Object.freeze({id:'soapy-local',label:'Local SoapySDR',capabilities:['raw-iq'],connection:'loopback-http',status:'implemented'})
 ]),
 loadDirectory:()=>loadDirectory(false)
});
loadDirectory(false);
})();