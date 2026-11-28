const gallery = document.querySelector('.case-track');
const cases = Array.from(gallery.querySelectorAll('.case'));

function updateGallery(index) {
  if (index === -1) delete gallery.dataset.active;
  else if (gallery.dataset.active === String(index)) return;
  else gallery.dataset.active = index;
  cases.forEach((item, position) => {
    item.classList.toggle('is-expanded', index === position);
  });
}

cases.forEach((item, index) => {
  item.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'mouse') updateGallery(index);
  });
  item.addEventListener('focusin', () => updateGallery(index));
});
gallery.addEventListener('pointerleave', () => updateGallery(cases.indexOf(document.activeElement)));
gallery.addEventListener('focusout', (event) => {
  if (!gallery.contains(event.relatedTarget)) updateGallery(-1);
});

const serviceOptions = Array.from(document.querySelectorAll('[name="service"]'));
const serviceControls = [
  ['previous-service', -1],
  ['next-service', 1]
];

serviceControls.forEach(([id, offset]) => {
  document.getElementById(id).addEventListener('click', () => {
    const current = serviceOptions.findIndex(option => option.checked);
    const next = (current + offset + serviceOptions.length) % serviceOptions.length;
    serviceOptions[next].checked = true;
  });
});

const video = document.getElementById('reel');
const frame = document.getElementById('vimeo');
const reel = frame.parentElement;
const playerOrigin = 'https://player.vimeo.com';
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
let wantsPlayback = false;
let vimeoTime = null;
let vimeoWatchdog;

function post(method, value) {
  frame.contentWindow?.postMessage({method, value}, playerOrigin);
}

function showLocalVideo() {
  reel.classList.remove('vimeo-playing');
  if (wantsPlayback) video.play().catch(() => {});
}

function setPlayback(shouldPlay) {
  wantsPlayback = shouldPlay;
  clearTimeout(vimeoWatchdog);
  vimeoTime = null;

  if (!shouldPlay) {
    video.pause();
    post('pause');
    return;
  }

  showLocalVideo();
  if (frame.hasAttribute('src')) post('play');
  else frame.src = frame.dataset.src;

}

function subscribeToVimeo() {
  post('addEventListener', 'timeupdate');
  if (!wantsPlayback) post('pause');
}

frame.addEventListener('load', subscribeToVimeo);
window.addEventListener('message', (event) => {
  if (event.origin !== playerOrigin || event.source !== frame.contentWindow) return;
  let message;
  try {
    message = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
  } catch {
    return;
  }
  if (message?.event === 'ready') subscribeToVimeo();
  if (message?.event !== 'timeupdate' || !wantsPlayback) return;

  const time = message.data?.seconds;
  if (!Number.isFinite(time) || time === vimeoTime) return;
  const hasMoved = vimeoTime !== null;
  vimeoTime = time;
  if (!hasMoved) return;

  reel.classList.add('vimeo-playing');
  video.pause();
  clearTimeout(vimeoWatchdog);
  vimeoWatchdog = setTimeout(() => {
    vimeoTime = null;
    showLocalVideo();
  }, 4000);
});

motion.addEventListener('change', ({matches}) => setPlayback(!matches));
setPlayback(!motion.matches);
