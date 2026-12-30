'use strict';
const $ = sel => document.querySelector(sel);
const cards = Array.from(document.querySelectorAll('.tile'));
const titles = card => card.querySelector('h2').textContent;
const popup = $('#popup'), home = $('#home'), player = $('#player'), stage = $('#stage');
let current = null, audio, soundOn = true;
function load(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}
function showSaves() {
  // The games own these records. Only display a hint, never migrate or rewrite them.
  const run = load('aotRaidRun');
  const slots = load('neverending.voyage.1')?.slots;
  $('.raid .saved').hidden = !(run && Array.isArray(run.squad) && Array.isArray(run.history));
  $('.never .saved').hidden = !(slots?.N || slots?.Y);
}
window.addEventListener('storage',showSaves);
window.addEventListener('pageshow',showSaves);

function ding(hz=520) {
  if (!soundOn) return;
  try {
    audio ??= new AudioContext();
    audio.resume();
    [hz,hz*1.5].forEach((f,i) => {
      const osc=audio.createOscillator(), gain=audio.createGain(), t=audio.currentTime+i*.084;
      osc.frequency.value=f;
      gain.gain.setValueAtTime(.075,t);
      gain.gain.exponentialRampToValueAtTime(.001,t+.19);
      osc.connect(gain).connect(audio.destination);
      osc.start(t);
      osc.stop(t+.2);
    });
  } catch {}
}
function paintSound() {
  $('#wave').setAttribute('d',soundOn?'M17 9Q20 12 17 15M20 6Q25 12 20 18':'M17 9L23 15M23 9L17 15');
  $('#sound').setAttribute('aria-label',soundOn?'메뉴 효과음 끄기':'메뉴 효과음 켜기');
}
soundOn=load('quest.sound')!==false;
paintSound();
$('#sound').onclick=()=>{
  soundOn=!soundOn;
  try { localStorage.setItem('quest.sound',String(soundOn)); } catch {}
  paintSound();
  ding(600);
};

function dialog(title,message,action,confirm,card) {
  $('#art').replaceChildren();
  if(card) $('#art').append(card.querySelector('.cover').cloneNode(true));
  $('#heading').textContent=title;
  $('#message').textContent=message;
  $('#cancel').hidden=!confirm;
  $('#ok').textContent=action;
  $('#ok').onclick=()=>{popup.close(); confirm?.();};
  popup.showModal();
  ding();
}
$('#help').onclick=()=>dialog('모험관 이용 안내','진격거 레이드와 NEVER ENDING의 진행 기록은 지금 쓰는 브라우저에 저장돼요. 길의 전쟁은 친구를 초대하거나 AI와 연습할 수 있어요. 게임 화면 왼쪽 위의 모험관 버튼으로 돌아오세요. 스피커 버튼은 메뉴 효과음만 조절해요.','확인');
$('#cancel').onclick=()=>popup.close();
$('#random').onclick=()=>{
  const card=cards[Math.floor(Math.random()*cards.length)];
  dialog(titles(card),card.querySelector('.desc').textContent,'게임 시작',()=>card.click(),card);
};

// Only the three bundled pages may run here. Invite codes stay on the parent URL.
function sync() {
  const card=cards.find(item=>item.hash===location.hash) || null;
  if (card===current) return;
  const previous=current;
  current=card;
  if(popup.open) popup.close();
  stage.replaceChildren();
  home.hidden=!!card;
  player.hidden=!card;
  document.title=card ? titles(card)+' · 짱가모험관' : '짱가모험관';
  if (!card) {
    if (document.fullscreenElement===player) document.exitFullscreen().catch(()=>{});
    showSaves();
    previous?.focus({preventScroll:true});
    return;
  }
  const frame=document.createElement('iframe');
  $('#playing').textContent=frame.title=titles(card);
  $('#loading').hidden=false;
  frame.allow='autoplay; fullscreen; clipboard-write';
  frame.allowFullscreen=true;
  frame.addEventListener('load',()=>{
    if (!frame.isConnected) return;
    $('#loading').hidden=true;
    frame.focus();
  },{once:true});
  frame.src=card.dataset.src;
  stage.append(frame);
}
for (const card of cards) {
  card.addEventListener('click',event=>{
    if(event.button!==0 || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    ding();
    history.pushState({fromLobby:true},'',card.hash);
    sync();
  });
}
function leave() {
  if(history.state?.fromLobby) return history.back();
  const url=new URL(location.href);
  url.hash='';
  url.searchParams.delete('chess');
  history.replaceState(null,'',url);
  sync();
}
$('#back').onclick=()=>{
  let playingChess=false;
  try { playingChess=current?.hash==='#chess' && stage.firstChild?.contentDocument?.querySelector('#lobby')?.classList.contains('hide'); } catch {}
  if(playingChess) {
    dialog('모험관으로 돌아갈까?','진행 중인 게임과 연결이 끊겨요. 친구와 대전 중이라면 게임 안에서 먼저 나가 주세요.','모험관으로',leave);
  } else leave();
};
const expand=$('#expand');
expand.hidden=!document.fullscreenEnabled;
expand.onclick=async()=>{
  try {
    if(document.fullscreenElement) await document.exitFullscreen();
    else await player.requestFullscreen();
  } catch { expand.hidden=true; }
};
document.addEventListener('fullscreenchange',()=>{
  const label=document.fullscreenElement?'전체 화면 종료':'전체 화면';
  expand.querySelector('span').textContent=label;
  expand.setAttribute('aria-label',label);
});
window.addEventListener('hashchange',sync);
window.addEventListener('popstate',sync);
showSaves();
sync();
