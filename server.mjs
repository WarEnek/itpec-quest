import http from 'node:http';
import {readFileSync, mkdirSync, existsSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {randomBytes, randomUUID, scrypt as rawScrypt, timingSafeEqual, createHash} from 'node:crypto';
import {promisify} from 'node:util';
import {gzipSync} from 'node:zlib';
import './vendor/engine.js';

const root=path.dirname(fileURLToPath(import.meta.url)), E=globalThis.GameEngine;
const course=JSON.parse(readFileSync(path.join(root,'vendor/data.json'),'utf8'));
const ids=new Set(course.questions.map(q=>q.id));
const scrypt=promisify(rawScrypt), sha=s=>createHash('sha256').update(s).digest('hex');
const SESSION_DAYS=30;
const fail=(status,message)=>Object.assign(new Error(message),{status});
const token=()=>randomBytes(32).toString('base64url');
const userName = value => {
  if(typeof value!=='string'||! /^[a-zA-Z0-9_\-]{3,32}$/.test(value)) throw fail(400,'Логин: 3–32 латинские буквы, цифры, _ или -.');
  return value.toLowerCase();
};
const passwordCheck = value => {if(typeof value!=='string'||value.length<8||value.length>128)throw fail(400,'Пароль должен содержать от 8 до 128 символов.');};
async function passwordHash(password){const salt=randomBytes(16).toString('hex');return salt+':'+(await scrypt(password,salt,64,{N:32768,r:8,p:1,maxmem:64*1024*1024})).toString('hex');}
async function passwordMatches(password,hash){const [salt,encoded]=hash.split(':');const key=await scrypt(password,salt,64,{N:32768,r:8,p:1,maxmem:64*1024*1024});return timingSafeEqual(key,Buffer.from(encoded,'hex'));}

export function cleanProgress(raw){
  if(!raw||raw.version!==1||!raw.records||typeof raw.records!=='object'||Array.isArray(raw.records))throw fail(400,'Некорректное сохранение.');
  if(Object.keys(raw.records).length>400)throw fail(400,'Слишком много записей в сохранении.');
  for(const [id,r] of Object.entries(raw.records))if(!ids.has(id)||!r||![0,1,2].includes(r.stage))throw fail(400,'Неизвестный вопрос или этап.');
  const s=E.clean(raw,course.questions);
  s.settings.studyMode=raw.settings?.studyMode==='free'?'free':'route';
  if(raw.contentVersion===2)s.contentVersion=2;
  for(const [id,r]of Object.entries(s.records))for(const field of ['solved','reviewed'])if(Number.isSafeInteger(raw.records[id][field]))r[field]=raw.records[id][field];
  if(Number.isSafeInteger(raw.started)&&raw.started>0)s.started=raw.started;
  const a=raw.active;
  if(a&&ids.has(a.qid)&&['original','method','transfer','proof','teach'].includes(a.phase)&&Number.isSafeInteger(a.seed)&&a.seed>0&&a.seed<=4294967295){
    s.active={qid:a.qid,phase:a.phase,seed:a.seed,lessonVersion:Number.isInteger(a.lessonVersion)&&a.lessonVersion>=0&&a.lessonVersion<=100?a.lessonVersion:0,pick:typeof a.pick==='string'?a.pick.slice(0,50):null,review:!!a.review,reviewFailed:!!a.reviewFailed,helped:!!a.helped,teachFrom:['original','method','transfer','proof'].includes(a.teachFrom)?a.teachFrom:'original',step:Math.max(0,Math.min(99,Number(a.step)||0)),mistake:!!a.mistake};
    if(a.exerciseFormat==='exam-v1'&&a.qid.startsWith('B-'))s.active.exerciseFormat='exam-v1';
    if(a.exerciseFormat==='practice-v2')s.active.exerciseFormat='practice-v2';
  }
  const b=raw.bossAttempt;
  if(s.active&&b&&['A','B'].includes(b.world)&&E.mastered(s,b.world)===course.questions.filter(q=>q.world===b.world).length&&Array.isArray(b.ids)&&b.ids.length===6&&b.ids.every(id=>ids.has(id)&&id.startsWith(b.world+'-'))&&Number.isInteger(b.index)&&b.index>=0&&b.index<6&&b.ids[b.index]===s.active.qid)s.bossAttempt={world:b.world,ids:b.ids,index:b.index,failed:!!b.failed};
  return s;
}

export function createQuestServer({dataDir=process.env.DATA_DIR||path.join(root,'data'),secure=process.env.NODE_ENV==='production',rateLimits=true}={}){
  const COOKIE=secure?'__Host-itpec_quest_session':'itpec_quest_session';
  mkdirSync(dataDir,{recursive:true,mode:0o700});
  const db=new DatabaseSync(path.join(dataDir,'quest.sqlite'));
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL, recovery_hash TEXT NOT NULL, created_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS session_expiry ON sessions(expires_at);
    CREATE TABLE IF NOT EXISTS progress(user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, state TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS limits(key TEXT PRIMARY KEY, hits INTEGER NOT NULL, reset_at INTEGER NOT NULL);`);
  const sql=(query,...args)=>db.prepare(query).get(...args);
  const run=(query,...args)=>db.prepare(query).run(...args);
  const assets=new Map();
  for(const [url,file,type,privateAsset] of [
    ['/','index.html','text/html',false],['/play','play.html','text/html',true],
    ['/original','original.html','text/html',true],
    ['/favicon.svg','favicon.svg','image/svg+xml',false],
    ['/sw.js','sw.js','text/javascript',false],['/offline.js','offline.js','text/javascript',false],
    ['/theme.js','theme.js','text/javascript',false],['/theme.css','theme.css','text/css',false],
    ['/mobile.css','mobile.css','text/css',false],
    ['/focus.js','focus.js','text/javascript',false],['/focus.css','focus.css','text/css',false],
    ['/trace-engine.js','trace-engine.js','text/javascript',false],['/trace-basics.js','trace-basics.js','text/javascript',false],
    ['/trace-search-sort.js','trace-search-sort.js','text/javascript',false],['/trace-recursion-structures.js','trace-recursion-structures.js','text/javascript',false],['/trace.css','trace.css','text/css',false],
    ['/manifest.webmanifest','manifest.webmanifest','application/manifest+json',false],
    ['/fonts.css','fonts.css','text/css',false],
    ['/fonts/golos.ttf','fonts/golos.ttf','font/ttf',false],['/fonts/manrope.ttf','fonts/manrope.ttf','font/ttf',false],
    ['/fonts/golos-OFL.txt','fonts/golos-OFL.txt','text/plain',false],['/fonts/manrope-OFL.txt','fonts/manrope-OFL.txt','text/plain',false],
    ['/original.js','original.js','text/javascript',false],['/original.css','original.css','text/css',false],
    ['/auth.js','auth.js','text/javascript',false],['/account.js','account.js','text/javascript',true],
    ['/account.css','account.css','text/css',false],['/course.js','course.js','text/javascript',true],
    ['/gsap-3.14.2.min.js','gsap-3.14.2.min.js','text/javascript',false],
    ['/polish.js','polish.js','text/javascript',false],['/polish.css','polish.css','text/css',false],
    ['/react-bits.js','react-bits.js','text/javascript',false],['/react-bits.css','react-bits.css','text/css',false],
    ['/react-bits.LICENSE.txt','react-bits.LICENSE.txt','text/plain',false],
    ['/visual.css','visual.css','text/css',false],
    ['/game.js','game.js','text/javascript',true],['/game.css','game.css','text/css',true]]){
    const bytes=readFileSync(path.join(root,'public',file));assets.set(url,{bytes,gzip:gzipSync(bytes),type,privateAsset});
  }
  let hashing=0;
  const offlineAssets=[...assets].filter(([url])=>url!=='/sw.js').map(([url,asset])=>({url,bytes:asset.bytes.length,sha256:sha(asset.bytes)}));
  const offlineManifest={version:sha(JSON.stringify(offlineAssets)),assets:offlineAssets,bytes:offlineAssets.reduce((n,a)=>n+a.bytes,0)};
  const dummyHash='b984e8c2255065c50b55e55fb1bd90eda:'+Buffer.alloc(64).toString('hex');
  const cookies=req=>Object.fromEntries((req.headers.cookie||'').split(';').map(x=>x.trim().split('=')));
  function session(req){const key=cookies(req)[COOKIE];if(!key||key.length>100)return null;return sql('SELECT u.id,u.username FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>?',sha(key),Date.now());}
  function snapshot(id,since=null){const row=sql('SELECT state,revision,updated_at FROM progress WHERE user_id=?',id);return{...(since===String(row.revision)?{}:{state:JSON.parse(row.state)}),revision:row.revision,updatedAt:row.updated_at};}
  function setSession(res,id){const secret=token();run('INSERT INTO sessions VALUES(?,?,?)',sha(secret),id,Date.now()+SESSION_DAYS*864e5);res.setHeader('Set-Cookie',`${COOKIE}=${secret}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_DAYS*86400}${secure?'; Secure':''}`);}
  function limit(key,max,windowMs){
    if(!rateLimits)return;
    const now=Date.now();
    const n=sql(`INSERT INTO limits VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET hits=CASE WHEN reset_at<=? THEN 1 ELSE hits+1 END, reset_at=CASE WHEN reset_at<=? THEN excluded.reset_at ELSE reset_at END RETURNING hits`,key,now+windowMs,now,now);
    if(n.hits>max)throw fail(429,'Слишком много попыток. Подожди несколько минут.');
  }
  async function expensive(fn){if(hashing>=3)throw fail(503,'Сервер занят. Попробуй через несколько секунд.');hashing++;try{return await fn()}finally{hashing--;}}
  function json(res,status,data){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data));}
  async function body(req){
    if(!(req.headers['content-type']||'').startsWith('application/json'))throw fail(415,'Нужен JSON.');
    if(Number(req.headers['content-length'])>2_000_000)throw fail(413,'Сохранение слишком большое.');
    let size=0;const chunks=[];for await(const c of req){size+=c.length;if(size>2_000_000)throw fail(413,'Сохранение слишком большое.');chunks.push(c)}
    try{return JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{throw fail(400,'Некорректный JSON.')}
  }
  function checkOrigin(req){
    const origin=req.headers.origin;
    const allowed=process.env.APP_ORIGIN||`${secure?'https':'http'}://${req.headers.host}`;
    if(origin!==allowed||req.headers['sec-fetch-site']==='cross-site')throw fail(403,'Запрос должен идти со страницы игры.');
  }
  const server=http.createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','same-origin');
    res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()');
    // Allow Ardor embedding. Authentication still requires first-party cookies.
    res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'");
    if(secure)res.setHeader('Strict-Transport-Security','max-age=31536000');
    const url=new URL(req.url,'http://localhost'), route=url.pathname;
    try{
      if(route==='/healthz'&&req.method==='GET'){sql('SELECT 1');json(res,200,{ok:true,app:'itpec-quest',version:'1.16.1'});return}
      if(route==='/offline-manifest'&&req.method==='GET'){json(res,200,offlineManifest);return}
      if(route==='/robots.txt'){res.writeHead(200,{'Content-Type':'text/plain'});res.end('User-agent: *\nDisallow: /play\nDisallow: /api/\n');return}
      const user=session(req);
      // A different login in another tab changes the shared cookie. Old tabs
      // must not upload their cached progress into that new account.
      if(route==='/api/progress'&&req.headers['x-quest-user']&&req.headers['x-quest-user']!==user?.id)throw fail(401,'Аккаунт изменился. Войди заново.');
      if(req.method==='GET'&&assets.has(route)){
        const asset=assets.get(route);
        res.setHeader('X-Quest-Build',offlineManifest.version);
        if(asset.privateAsset&&!user){if(route==='/play'){res.writeHead(302,{Location:'/'});res.end();}else json(res,401,{error:'Войди в аккаунт.'});return}
        const zipped=(req.headers['accept-encoding']||'').includes('gzip');res.setHeader('Content-Type',asset.type+'; charset=utf-8');res.setHeader('Vary','Accept-Encoding');if(zipped)res.setHeader('Content-Encoding','gzip');res.end(zipped?asset.gzip:asset.bytes);return;
      }
      if(route==='/api/session'&&req.method==='GET'){if(!user)throw fail(401,'Войди в аккаунт.');json(res,200,{user,...snapshot(user.id)});return}
      if(route==='/api/original'&&req.method==='GET'){
        if(!user)throw fail(401,'Войди в аккаунт.');
        const q=course.questions.find(q=>q.id===url.searchParams.get('q'));
        if(!q)throw fail(404,'Оригинал не найден.');
        json(res,200,{id:q.id,world:q.world,season:q.season,number:q.number,images:q.images.map(id=>course.images[id])});return;
      }
      if(route==='/api/progress'&&req.method==='GET'){if(!user)throw fail(401,'Войди в аккаунт.');json(res,200,snapshot(user.id,url.searchParams.get('since')));return}
      if(!['POST','PUT'].includes(req.method))throw fail(404,'Страница не найдена.');
      checkOrigin(req);
      // Real client IP is supplied by the gateway. Account-level limits remain effective independently.
      const client=String(req.headers['x-forwarded-for']||req.socket.remoteAddress).split(',')[0].trim().slice(0,100);
      limit('all:'+client,600,60_000);
      const b=await body(req);
      if(!b||typeof b!=='object'||Array.isArray(b))throw fail(400,'Некорректный запрос.');
      if(['/api/register','/api/login','/api/recover'].includes(route)&&req.method==='POST'){
        const name=userName(b.username);passwordCheck(b.password);
        limit('auth-ip:'+client,80,600_000);limit('auth-name:'+name,20,600_000);
        if(route==='/api/register'){
          limit('register:'+client,15,3600_000);
          if(sql('SELECT id FROM users WHERE username=?',name))throw fail(409,'Этот логин уже занят.');
          const hashed=await expensive(()=>passwordHash(b.password)), recoveryCode=token(),id=randomUUID(),state=E.fresh(),now=Date.now();
          db.exec('BEGIN IMMEDIATE');try{run('INSERT INTO users VALUES(?,?,?,?,?)',id,name,hashed,sha(recoveryCode),now);run('INSERT INTO progress VALUES(?,?,0,?)',id,JSON.stringify(state),now);db.exec('COMMIT')}catch(err){db.exec('ROLLBACK');if(sql('SELECT id FROM users WHERE username=?',name))throw fail(409,'Этот логин уже занят.');throw err}
          setSession(res,id);json(res,201,{user:{id,username:name},recoveryCode,...snapshot(id)});return;
        }
        const found=sql('SELECT * FROM users WHERE username=?',name);
        if(route==='/api/login'){
          const ok=await expensive(()=>passwordMatches(b.password,found?.password_hash||dummyHash));
          if(!ok||!found||sql('SELECT password_hash FROM users WHERE id=?',found.id)?.password_hash!==found.password_hash)throw fail(401,'Неверный логин или пароль.');setSession(res,found.id);json(res,200,{user:{id:found.id,username:name},...snapshot(found.id)});return;
        }
        if(typeof b.recoveryCode!=='string'||b.recoveryCode.length>100||!found||!timingSafeEqual(Buffer.from(sha(b.recoveryCode.trim())),Buffer.from(found.recovery_hash)))throw fail(401,'Логин или код восстановления неверен.');
        const hashed=await expensive(()=>passwordHash(b.password)),recoveryCode=token();
        // Compare-and-swap prevents reusing the recovery code in concurrent requests.
        db.exec('BEGIN IMMEDIATE');try{const r=run('UPDATE users SET password_hash=?,recovery_hash=? WHERE id=? AND recovery_hash=?',hashed,sha(recoveryCode),found.id,found.recovery_hash);if(r.changes!==1)throw fail(401,'Этот код уже использован.');run('DELETE FROM sessions WHERE user_id=?',found.id);db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}
        setSession(res,found.id);json(res,200,{user:{id:found.id,username:name},recoveryCode,...snapshot(found.id)});return;
      }
      if(!user)throw fail(401,'Сессия завершилась. Войди снова — локальная копия сохранена.');
      if(route==='/api/logout'&&req.method==='POST'){run('DELETE FROM sessions WHERE token_hash=?',sha(cookies(req)[COOKIE]||''));res.setHeader('Set-Cookie',`${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure?'; Secure':''}`);json(res,200,{ok:true});return}
      if(route==='/api/progress'&&req.method==='PUT'){
        if(!Number.isSafeInteger(b.revision)||b.revision<0)throw fail(400,'Некорректная версия сохранения.');
        const current=snapshot(user.id);
        if(current.state.contentVersion===2&&b.state?.contentVersion!==2)throw fail(426,'Игра обновлена. Обнови страницу: старый клиент не может заменить новое сохранение. Локальная копия сохранена.');
        const oldAttempt=current.state.active,newAttempt=b.state?.active;
        if(oldAttempt?.exerciseFormat==='exam-v1'&&newAttempt?.qid===oldAttempt.qid&&newAttempt?.seed===oldAttempt.seed&&newAttempt.exerciseFormat!=='exam-v1')throw fail(426,'Обнови игру: эта попытка использует новые экзаменационные задания. Выбранный ответ сохранён в аккаунте.');
        if(oldAttempt?.exerciseFormat==='practice-v2'&&newAttempt?.qid===oldAttempt.qid&&newAttempt?.seed===oldAttempt.seed&&newAttempt.exerciseFormat!=='practice-v2')throw fail(426,'Обнови игру: эта попытка использует новые самостоятельные задачи. Выбранный ответ сохранён в аккаунте.');
        const state=cleanProgress(b.state),now=Date.now();
        const changed=run('UPDATE progress SET state=?, revision=revision+1, updated_at=? WHERE user_id=? AND revision=?',JSON.stringify(state),now,user.id,b.revision);
        if(!changed.changes){json(res,409,{error:'На другом устройстве уже есть более новое сохранение.',...snapshot(user.id)});return}
        json(res,200,{revision:b.revision+1,updatedAt:now});return;
      }
      throw fail(404,'Страница не найдена.');
    }catch(err){if(!res.headersSent){if(!err.status)console.error('Request failed:',err.code||err.name);if(err.status===429)res.setHeader('Retry-After','600');json(res,err.status||500,{error:err.status?err.message:'Не удалось сохранить данные. Повтори попытку.'})}else res.end();}
  });
  server.requestTimeout=20000;server.headersTimeout=15000;
  const cleanup=setInterval(()=>{run('DELETE FROM sessions WHERE expires_at<?',Date.now());run('DELETE FROM limits WHERE reset_at<?',Date.now())},60000);cleanup.unref();
  server.on('close',()=>{clearInterval(cleanup);db.close()});
  return server;
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  if(process.env.NODE_ENV==='production'&&!existsSync('/mnt/data'))throw Error('Persistent mount /mnt/data is missing; refusing to store accounts on an ephemeral disk.');
  const server=createQuestServer();server.listen(Number(process.env.PORT)||1337,'0.0.0.0',()=>console.log('ITPEC Quest ready'));
  for(const sig of ['SIGTERM','SIGINT'])process.on(sig,()=>server.close(()=>process.exit(0)));
}
