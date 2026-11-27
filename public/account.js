(()=>{
  'use strict';
  const $=id=>document.getElementById(id),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let user,revision=0,updatedAt=null,pending=null,inflight=null,pulling=null,editVersion=0,timer=null,blocked=null,started=false,storageKey,pendingKey,localOK=true,departing=false;
  const dialog=$('account-dialog');
  let offlineBoot=false,downloading=false;
  const offlineStatus=()=>setStatus(localOK?'Офлайн · сохранено на устройстве':'Нет локального сохранения · скачай копию',!localOK);
  function remember(state){try{QuestOffline.remember(user,revision,updatedAt,state)}catch{localOK=false}}
  function setStatus(text,error=false){$('sync-status').textContent=text;$('sync-status').dataset.state=error?'error':'ok';}
  function writePending(){try{if(pending)localStorage.setItem(pendingKey,JSON.stringify({revision,state:pending,at:Date.now()}));else localStorage.removeItem(pendingKey)}catch{localOK=false}}
  async function request(url,method='GET',value){const res=await fetch(url,{method,headers:{...(value?{'Content-Type':'application/json'}:{}),...(user&&url.startsWith('/api/progress')?{'X-Quest-User':user.id}:{})},body:value?JSON.stringify(value):undefined,keepalive:false,signal:AbortSignal.timeout(15000)});const data=await res.json();if(!res.ok)throw Object.assign(Error(data.error||'Ошибка сервера.'),{status:res.status,data});return data;}
  function savedStatus(){setStatus(localOK?'Сохранено в аккаунте':'Сохранено · без локальной копии')}
  function sessionExpired(){
    try{QuestOffline.disable(user?.id)}catch{}
    blocked='session';setStatus('Нужно войти заново · копия на устройстве',true);
    openDialog('Сессия завершилась','<p>Войди в тот же аккаунт. Несохранённые изменения остаются на этом устройстве и будут предложены после входа.</p><button id="expired-export" class="quest-secondary">Скачать резервную копию</button><a class="quest-primary" href="/">Войти заново</a>',true);
    $('expired-export').onclick=()=>download(pending||window.QuestGame?.getState()||window.QuestAccount?.initial);
  }
  const summary=s=>{const records=Object.values(s?.records||{});return `${records.filter(r=>r.stage===2).length} закреплено · ${records.filter(r=>r.stage===1).length} на повторении${s?.active?' · есть незавершённая задача':''}`};
  function download(state,name='itpec-quest-save.json'){const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  function openDialog(title,html,locked=false){$('account-title').textContent=title;$('account-content').innerHTML=html;$('account-close').hidden=locked;dialog.dataset.locked=locked?'yes':'no';if(!dialog.open)dialog.showModal();window.QuestMotion?.dialog(dialog);}
  $('account-close').onclick=()=>dialog.close();dialog.addEventListener('cancel',e=>{if(dialog.dataset.locked==='yes')e.preventDefault()});
  function showConflict(server){
    blocked='conflict';setStatus('Две версии прогресса · выбери копию',true);
    openDialog('Прогресс изменился на другом устройстве',`<p>Чтобы не потерять результаты, автоматическая перезапись остановлена. Можно скачать обе копии и выбрать, с какой продолжать.</p><div class="account-summary"><b>На этом устройстве</b><br>${esc(summary(pending))}<br><br><b>В аккаунте</b><br>${esc(summary(server.state))}<br><small>${esc(new Date(server.updatedAt).toLocaleString('ru'))}</small></div><button class="quest-secondary" id="conflict-export">Скачать обе копии</button><button class="quest-primary" id="conflict-server">Продолжить с версией аккаунта</button><button class="quest-secondary" id="conflict-local">Заменить облачную версию этой копией</button><p class="privacy-note">Версии не объединяются автоматически: это могло бы нарушить порядок закрепления.</p>`,true);
    $('conflict-export').onclick=()=>{download(pending,'itpec-local-copy.json');setTimeout(()=>download(server.state,'itpec-cloud-copy.json'),200)};
    $('conflict-server').onclick=()=>{download(pending,'itpec-before-switch.json');departing=true;pending=null;writePending();location.reload()};
    $('conflict-local').onclick=async()=>{download(server.state,'itpec-cloud-before-replace.json');revision=server.revision;blocked=null;writePending();dialog.close();await flush();if(!blocked&&!pending&&!started)location.reload();};
  }
  async function flush(){
    if(inflight)return inflight;if(!pending||blocked||departing)return;
    if(!navigator.onLine){offlineStatus();return}
    const snapshot=pending;
    setStatus('Сохраняем…');
    inflight=(async()=>{try{
      const result=await request('/api/progress','PUT',{revision,state:snapshot});offlineBoot=false;revision=result.revision;updatedAt=result.updatedAt;remember(snapshot);if(pending===snapshot)pending=null;writePending();setStatus(pending?'Сохраняем изменения…':localOK?'Сохранено в аккаунте':'Сохранено · без локальной копии');
    }catch(err){if(err.status===409){showConflict(err.data)}else if(err.status===401){sessionExpired()}else if(err.status===426){blocked='upgrade';setStatus('Обнови страницу · изменения сохранены локально',true);openDialog('Доступна новая версия','<p>Чтобы продолжить синхронизацию, обнови страницу. Локальные изменения сохранены и будут восстановлены.</p><button id="upgrade-reload" class="quest-primary">Обновить игру</button><button id="upgrade-backup" class="quest-secondary">Скачать копию</button>');$('upgrade-reload').onclick=async()=>{const button=$('upgrade-reload');button.disabled=true;try{await QuestOffline.prepare();location.reload()}catch{button.disabled=false;button.textContent='Не удалось обновить · повторить'}};$('upgrade-backup').onclick=()=>download(pending);}else setStatus(localOK?'Нет связи · сохранено на устройстве':'Нет связи · скачай резервную копию',true);
    }finally{inflight=null;if(pending&&!blocked)timer=setTimeout(flush,3000)}})();
    return inflight;
  }
  function changed(state){if(departing)return;editVersion++;pending=structuredClone(state);writePending();clearTimeout(timer);if(!navigator.onLine){offlineStatus();return}setStatus(blocked?'Синхронизация приостановлена':'Есть изменения…',!!blocked);if(!blocked)timer=setTimeout(flush,650);}
  async function pull(){
    if(!started||blocked||departing||pending||inflight)return false;
    if(!navigator.onLine){offlineStatus();return false}
    if(pulling)return pulling;
    const fromRevision=revision,fromEdit=editVersion;
    // A delayed GET may belong to the state before a click or a successful PUT.
    // Never adopt its revision unless the corresponding state is also applied.
    const current=()=>!departing&&!blocked&&!pending&&!inflight&&revision===fromRevision&&editVersion===fromEdit;
    pulling=(async()=>{try{
      const cloud=await request('/api/progress?since='+fromRevision);
      if(!current())return false;
      if(!Number.isSafeInteger(cloud.revision)||cloud.revision<revision)throw Error('Invalid cloud revision');
      if(cloud.revision!==revision){
        if(!window.QuestGame.applyRemote(cloud.state)){setStatus('Доступен прогресс с другого устройства');return false}
        revision=cloud.revision;
        try{localStorage.setItem(storageKey,JSON.stringify(cloud.state))}catch{localOK=false}
      }
      offlineBoot=false;updatedAt=cloud.updatedAt;if(cloud.state)remember(cloud.state);savedStatus();return true;
    }catch(err){if(current()){if(err.status===401)sessionExpired();else if(offlineBoot&&!err.status)offlineStatus();else setStatus('Не удалось проверить облако · повторим автоматически',true)}return false;
    }finally{pulling=null}})();
    return pulling;
  }
  async function sync(){await flush();return pull()}
  function account(){
    if(blocked)return;
    openDialog('Экспедиция '+user.username,`<div class="account-summary">${esc(summary(window.QuestGame?.getState()))}<br><small>${updatedAt?'Последнее облачное сохранение: '+esc(new Date(updatedAt).toLocaleString('ru')):'Сохранение появится после первого действия.'}</small></div><p>Этот логин открывает твой прогресс на любом устройстве. При потере связи изменения сохраняются локально и отправляются после её восстановления.</p><button id="sync-now" class="quest-primary">Синхронизировать сейчас</button><button id="account-export" class="quest-secondary">Скачать резервную копию</button><button id="account-logout" class="quest-secondary">Сохранить и выйти</button><p id="account-error" class="auth-error" role="alert"></p><p class="privacy-note">Для восстановления пароля нужен резервный код, выданный при регистрации. Почту мы не запрашиваем.</p>`);
    const offlineLink=document.createElement('button');offlineLink.className='quest-secondary';offlineLink.textContent='Курс для полёта';offlineLink.onclick=offlineMenu;$('account-content').prepend(offlineLink);
    $('account-export').onclick=()=>download(pending||window.QuestGame.getState());
    $('sync-now').onclick=async()=>{const ok=await sync();if(!blocked&&$('account-error'))$('account-error').textContent=ok?'Все изменения синхронизированы.':'Синхронизация пока не завершена. Повторим автоматически.'};
    $('account-logout').onclick=async()=>{try{await flush();if(pending||blocked){if(!blocked)$('account-error').textContent='Сначала нужно сохранить изменения. Можно скачать резервную копию.';return}departing=true;await request('/api/logout','POST',{});QuestOffline.disable(user.id);location.replace('/')}catch{departing=false;$('account-error').textContent='Не удалось выйти. Проверь подключение.'}};
  }
  $('account-button').onclick=()=>started&&account();
  async function refreshOffline(){
    try{const data=await QuestOffline.status(),ready=data.ready&&QuestOffline.profile()?.id===user?.id&&!!QuestOffline.snapshot(user.id);
      $('offline-button').textContent=ready?'Офлайн ✓':'Для полёта';$('offline-button').dataset.ready=String(ready);return {...data,ready};
    }catch{return {ready:false}}
  }
  async function offlineMenu(){
    if(blocked||!started)return;
    openDialog('Курс для полёта','<p id="offline-details" role="status">Проверяем загрузку…</p><progress id="offline-progress" max="1" value="0" hidden></progress><button id="offline-download" class="quest-primary" disabled>Скачать весь курс A + B</button><button id="offline-install" class="quest-secondary" hidden>Добавить на главный экран</button><p class="privacy-note">Открывай игру в этом же браузере или добавь её на главный экран. Офлайн-копия открывается без пароля.</p><p id="offline-storage-note" class="privacy-note">Не очищай данные сайта: здесь хранится офлайн-копия.</p><p id="offline-error" class="auth-error" role="alert"></p>');
    const details=$('offline-details'),button=$('offline-download'),progress=$('offline-progress'),error=$('offline-error');
    const render=async()=>{const data=await refreshOffline();if(!details.isConnected)return;
      details.textContent=data.ready?'Готово к полёту · 400 заданий и 456 фото. Разборы и закрепление доступны без интернета.':'Скачай задания, разборы, тренажёры и все оригиналы. Прогресс будет сохраняться на устройстве.';
      button.textContent=data.ready?'Проверить и обновить загрузку':'Скачать весь курс A + B';button.disabled=downloading||!navigator.onLine||!QuestOffline.supported;
      if(!navigator.onLine&&!data.ready)error.textContent='Для первой загрузки нужен интернет.';
      if(!QuestOffline.supported)error.textContent='Открой игру напрямую в обычном браузере по HTTPS.';
    };
    button.onclick=async()=>{
      if(downloading)return;downloading=true;button.disabled=true;error.textContent='';progress.hidden=false;
      let persisted=false;try{persisted=await navigator.storage?.persist?.()}catch{}
      try{
        if(!localOK)throw Error('Локальное сохранение недоступно. Освободи место и открой игру не в приватном режиме.');
        // Check the current cookie without adopting a remote revision. A cookie
        // switched in another tab must never authorize the previous user.
        await request('/api/progress?since='+revision);
        const before=await QuestOffline.status();
        const data=await QuestOffline.prepare(p=>{progress.max=p.totalBytes;progress.value=p.bytes;details.textContent='Загружаем курс · '+Math.round(p.bytes/p.totalBytes*100)+'%';});
        await request('/api/progress?since='+revision);
        if(!QuestOffline.snapshot(user.id))throw Error('Не удалось сохранить аккаунт на устройстве.');
        QuestOffline.enable(user);
        // The offline entry must be controlled before we announce readiness.
        if(!navigator.serviceWorker.controller)await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error('Перезагрузи страницу и проверь готовность.')),8000);navigator.serviceWorker.addEventListener('controllerchange',()=>{clearTimeout(t);resolve()},{once:true})});
        progress.max=1;progress.value=1;await refreshOffline();
        details.textContent='Готово к полёту · 400 заданий, 456 фото · '+(data.bytes/1048576).toFixed(1)+' МБ';
        if(!persisted&&$('offline-storage-note'))$('offline-storage-note').textContent='При нехватке места браузер может очистить загрузку. Перед вылетом проверь отметку «Офлайн ✓».';
        const updated=before.ready&&before.version!==data.version;button.textContent=updated?'Открыть обновлённую игру':'Готово · вернуться к игре';button.onclick=()=>updated?location.reload():dialog.close();
      }catch(err){error.textContent=err.message||'Не удалось скачать курс. Проверь свободное место.';button.textContent='Повторить загрузку';if(err.status===401)sessionExpired()}
      finally{downloading=false;button.disabled=!navigator.onLine}
    };
    const install=$('offline-install');install.hidden=!QuestOffline.canInstall();install.onclick=()=>QuestOffline.install();
    await render();
  }
  $('offline-button').onclick=offlineMenu;
  function loadScript(src){return new Promise((resolve,reject)=>{const tag=document.createElement('script');tag.src=src;tag.onload=resolve;tag.onerror=()=>reject(Error('Не удалось загрузить игру.'));document.body.append(tag)})}
  async function boot(){
    $('boot-retry').hidden=true;$('boot-login').hidden=true;
    try{
      let data;
      try{data=await request('/api/session')}catch(err){
        if(err.status)throw err;
        data=await QuestOffline.resume();if(!data)throw Error('Перед полётом войди с интернетом и нажми «Для полёта». На этом устройстве пока нет полной офлайн-копии.');
        offlineBoot=true;
      }
      user=data.user;revision=data.revision;updatedAt=data.updatedAt;storageKey='itpec-quest:'+user.id;pendingKey=storageKey+':pending';$('account-button').textContent=user.username;
      if(!offlineBoot){if(QuestOffline.profile()?.id!==user.id)QuestOffline.disable();remember(data.state)}
      let cached;try{cached=JSON.parse(localStorage.getItem(pendingKey)||'null')}catch{localOK=false}
      let initial=data.state;
      if(cached?.state?.version===1){pending=cached.state;if(offlineBoot)revision=cached.revision;else if(cached.revision!==revision){showConflict(data);return}initial=pending;}
      window.QuestAccount={storageKey,initial,changed,flush};
      await loadScript('/course.js');for(const script of ['/trace-engine.js','/trace-basics.js','/trace-search-sort.js','/trace-recursion-structures.js'])await loadScript(script);await loadScript('/game.js');if(pending){pending=structuredClone(window.QuestGame.getState());writePending()}started=true;$('boot-screen').hidden=true;$('offline-button').disabled=false;if(offlineBoot)offlineStatus();else setStatus(pending?'Восстанавливаем локальные изменения…':'Сохранено в аккаунте');refreshOffline();sync();
    }catch(err){$('boot-message').textContent=err.status===401?'Войди в аккаунт, чтобы загрузить свой прогресс.':err.message||'Не удалось открыть игру. Твои сохранения не изменены.';if(err.status===401){try{QuestOffline.disable()}catch{}$('boot-login').hidden=false;setStatus('Нужен вход',true)}else{$('boot-retry').hidden=false;setStatus('Не удалось загрузить прогресс',true)}}
  }
  $('boot-retry').onclick=()=>location.reload();window.addEventListener('online',sync);window.addEventListener('focus',sync);window.addEventListener('offline',()=>setStatus('Нет связи · изменения останутся на устройстве',true));
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flush();else sync()});
  document.addEventListener('close',sync,true);
  // Hidden mobile tabs are often suspended. Check immediately on return, and
  // poll only visible pages; unchanged revisions omit the state payload.
  setInterval(()=>{if(document.visibilityState==='visible')sync()},3000);
  window.addEventListener('beforeunload',e=>{if(pending&&!localOK){e.preventDefault();e.returnValue=''}});
  boot();
})();
