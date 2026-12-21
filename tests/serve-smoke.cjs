const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const mime = {'.html':'text/html','.js':'text/javascript','.css':'text/css'};
const server = http.createServer((req,res)=>{
  const rel = decodeURIComponent((req.url||'/').split('?')[0]);
  const file = path.resolve(root, '.' + (rel==='/'?'/index.html':rel));
  if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
  fs.readFile(file,(err,data)=>{if(err){res.writeHead(404).end();return;}res.writeHead(200,{'content-type':mime[path.extname(file)]||'application/octet-stream'});res.end(data);});
});
server.listen(0,'127.0.0.1',async()=>{
  const base='http://127.0.0.1:'+server.address().port;
  try {
    for(const [url,needle] of [['/','OMNIFREQ | RF Workstation'],['/src/app.js','function makeSpectrum'],['/src/styles.css','.app-shell']]){
      const r=await fetch(base+url);if(!r.ok)throw new Error(url+' returned '+r.status);const body=await r.text();if(!body.includes(needle))throw new Error(url+' did not contain expected content');
    }
    console.log('HTTP smoke tests passed: index, application script and stylesheet served successfully.');
  } catch(e){console.error(e);process.exitCode=1;} finally{server.close();}
});
