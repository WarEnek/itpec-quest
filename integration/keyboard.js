// Inside game closure. Use the same click handlers as the visible controls.
function keyboardHelp(){
 modal('Клавиатура',`<div class="keyboard-help"><p><kbd>↑</kbd> <kbd>↓</kbd> или <kbd>←</kbd> <kbd>→</kbd> — выбрать ответ. <kbd>1–9</kbd> — его номер.</p><p><kbd>Enter</kbd> / <kbd>Пробел</kbd> — проверить выбранный ответ; в разборе и результате — продолжить.</p><p>В разборе: <kbd>←</kbd> / <kbd>Backspace</kbd> — назад, <kbd>→</kbd> — далее. <kbd>Home</kbd> — первый шаг, <kbd>End</kbd> — последний.</p><p><kbd>H</kbd> / <kbd>Р</kbd> — разбор. <kbd>O</kbd> / <kbd>Щ</kbd> — оригинал. <kbd>?</kbd> — эта памятка. <kbd>Esc</kbd> — закрыть окно или вернуться на карту без потери попытки.</p><p><kbd>Tab</kbd> / <kbd>Shift Tab</kbd> — перейти к элементу; Enter и пробел нажимают кнопку. Внутри схемы стрелки меняют её состояние, а не шаг урока.</p></div>`);
}
function keyboardClick(selector){const b=document.querySelector(selector);if(b&&!b.disabled)b.click()}
document.addEventListener('keydown',event=>{
 if(event.defaultPrevented||event.ctrlKey||event.metaKey||event.altKey||event.isComposing)return;
 const target=event.target instanceof Element?event.target:document.body;
 if(target.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="textbox"]'))return;
 if(window.QuestOriginal?.isModal()||target.closest('.original-viewer'))return;
 const dialog=document.querySelector('dialog[open]');
 if(dialog){if(event.key==='Escape'){event.preventDefault();dialog.close()}return}
 if(target.closest('[data-visual],.explanation-table,.visual-grid-scroll'))return;
 const key=event.key,lower=key.toLowerCase(),activation=key==='Enter'||key===' ',native=target.closest('button,a,summary,[role="button"]');
 if(event.repeat){if(activation||/^(Arrow|Backspace)/.test(key))event.preventDefault();return}
 if(key==='?'){event.preventDefault();keyboardHelp();return}
 if(key==='Escape'&&view==='mission'){event.preventDefault();navigate('map');return}
 if(target.matches('[data-island]')&&activation){event.preventDefault();target.click();return}
 // Focused buttons keep native semantics, except an answer's Enter confirms it.
 if(activation&&native&&!native.matches('[data-pick]'))return;
 if(view==='mission'&&s.active){
  if(lower==='h'||lower==='р'){event.preventDefault();keyboardClick('[data-action="help"]');return}
  if(lower==='o'||lower==='щ'){event.preventDefault();openImages(s.active.qid);return}
  if(s.active.phase==='teach'){
   if(key==='ArrowLeft'||key==='Backspace'){event.preventDefault();keyboardClick('[data-action="lab-prev"]');return}
   if(key==='Home'||key==='End'){event.preventDefault();s.active.step=key==='Home'?0:teachingSteps().length-1;save();render(false);return}
   if(key==='ArrowRight'||activation){event.preventDefault();keyboardClick('[data-action="lab-next"]');return}
  }else{
   const buttons=[...document.querySelectorAll('[data-pick]')];
   if(/^[1-9]$/.test(key)){event.preventDefault();buttons[Number(key)-1]?.click();return}
   if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End'].includes(key)){
    event.preventDefault();const old=buttons.findIndex(b=>b.dataset.pick===s.active.pick),forward=key==='ArrowDown'||key==='ArrowRight',index=key==='Home'?0:key==='End'?buttons.length-1:old<0?(forward?0:buttons.length-1):(old+(forward?1:-1)+buttons.length)%buttons.length;
    buttons[index]?.click();return;
   }
   if(activation){event.preventDefault();keyboardClick('[data-action="submit"]');return}
  }
 }
 if((view==='result'||view==='bossResult')&&(activation||key==='ArrowRight')){event.preventDefault();keyboardClick('.result-actions .primary,.result>.primary');return}
 if(view==='map'&&activation&&!native){event.preventDefault();keyboardClick('.mission-card [data-start]')}
});
