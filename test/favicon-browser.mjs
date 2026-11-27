import assert from 'node:assert/strict';
import {mkdtempSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {chromium} from '/root/workspace/blob-pop/node_modules/playwright/index.mjs';
import {createQuestServer} from '../server.mjs';
const server=process.env.QUEST_LIVE_URL?null:createQuestServer({dataDir:mkdtempSync('/tmp/quest-favicon-browser-'),secure:false,rateLimits:false});
if(server)await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base=(process.env.QUEST_LIVE_URL||'http://127.0.0.1:'+server.address().port).replace(/\/$/,''),origin=new URL(base).origin;
const browser=await chromium.launch({headless:true,executablePath:'/root/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 const context=await browser.newContext(),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await context.route('https://fonts.googleapis.com/**',r=>r.abort());
 let saved;
 for(const path of ['/','/play','/original']){
  if(path==='/play'){
   const reg=await context.request.post(base+'/api/register',{headers:{Origin:origin},data:{username:'favicon_'+Date.now().toString(36),password:randomBytes(24).toString('base64url')}});assert.equal(reg.status(),201);
   saved=await(await context.request.get(base+'/api/progress')).json();
  }
  await page.goto(base+path);const links=await page.locator('link[rel="icon"]').evaluateAll(nodes=>nodes.map(n=>({href:n.href,type:n.type,sizes:n.sizes.value})));
  assert.deepEqual(links,[{href:base+'/favicon.svg?v=1',type:'image/svg+xml',sizes:'any'}]);
  // Decode and rasterize the same asset at actual favicon sizes. This catches
  // invalid SVG, CSP blocking, wrong MIME or an unreadably empty drawing.
  const pixels=await page.evaluate(async()=>{
   const image=new Image();image.src=document.querySelector('link[rel="icon"]').href;await image.decode();
   return [16,32].map(size=>{const canvas=document.createElement('canvas');canvas.width=canvas.height=size;const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0,size,size);const bytes=ctx.getImageData(0,0,size,size).data;let light=0,dark=0;for(let i=0;i<bytes.length;i+=4){if(bytes[i+3]>200&&bytes[i]>190&&bytes[i+1]>140)light++;if(bytes[i+3]>200&&bytes[i]<70&&bytes[i+1]<100)dark++;}return{size,light,dark};});
  });
  for(const {size,light,dark}of pixels){assert(light>size*size*.12,path+' visible gold/white mark '+JSON.stringify(pixels));assert(dark>size*size*.2,path+' dark contrasting background');}
 }
 assert.deepEqual((await(await context.request.get(base+'/api/progress')).json()).state,saved.state);assert.deepEqual(errors,[]);
 console.log(JSON.stringify({passed:true,live:!!process.env.QUEST_LIVE_URL,pages:3,sizes:[16,32],errors}));
}finally{await browser.close();if(server)await new Promise(r=>server.close(r))}
