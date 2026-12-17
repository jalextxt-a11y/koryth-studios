const $ = selector => document.querySelector(selector);
const display = $('.display');
const showcase = $('.showcase');
const poster = $('.poster');
const canvas = $('.can');
const motion = $('.motion');
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
let reduced = motionPreference.matches;
const flavours = Array.from(document.querySelectorAll('.flavour'), chapter => ({
  chapter,
  name: chapter.querySelector('h2').textContent.trim(),
  ...chapter.dataset
}));

const menu = $('#menu');
const toggle = $('.menu-toggle');
function setMenu(open) {
  menu.classList.toggle('open', open);
  toggle.setAttribute('aria-expanded', open);
  toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}
toggle.addEventListener('click', () => {
  setMenu(!menu.classList.contains('open'));
  if (menu.classList.contains('open')) menu.querySelector('a').focus({preventScroll:true});
});
document.addEventListener('click', e => {
  if (!toggle.contains(e.target)) setMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && menu.classList.contains('open')) {
    setMenu(false);
    toggle.focus();
  }
});
$('.header').addEventListener('focusout', e => {
  if (!$('.header').contains(e.relatedTarget)) setMenu(false);
});

$('form').addEventListener('submit', e => {
  e.preventDefault();
  e.currentTarget.reset();
  $('#form-note').textContent = 'Thanks for trying Zuvvi! This is a demo. Nothing was sent or saved.';
});
$('form button').disabled = false;
$('#email').addEventListener('input', () => {
  $('#form-note').textContent = 'Demo only. Nothing is sent or saved.';
});

let active = 0;
let featured = 0;
let chapter = 0;
let scrollTurn = 0;
let buttonTurn = null;
function select(index) {
  if (active === index) return;
  active = index;
  const flavour = flavours[index];
  showcase.dataset.theme = flavour.fruit;
  $('.current span').textContent = flavour.name;
  document.querySelectorAll('.dots i').forEach((dot,i) => dot.classList.toggle('on', i === index));
  $('.wheel').src = 'art/' + flavour.fruit + '.webp';
  $('.wedge').src = 'art/' + flavour.fruit + '-half.webp';
  for (const leaf of document.querySelectorAll('.leaf')) {
    const image = flavour.leaf === 'petal' && leaf.matches('.right,.small') ? 'basil' : flavour.leaf;
    leaf.src = 'art/' + image + '.webp';
  }
  if (!display.classList.contains('live')) poster.src = 'art/can-' + flavour.fruit + '.png';
  poster.alt = `Zuvvi ${flavour.name}, ${flavour.colour === 'orange' ? 'an' : 'a'} ${flavour.colour} 330 ml can with a citrus and leaf illustration`;
}

function step(direction) {
  const next = (active + direction + flavours.length) % flavours.length;
  if (chapter > 0) {
    flavours[next].chapter.scrollIntoView();
    return;
  }
  if (render && moving()) buttonTurn = { start: performance.now(), from: active, direction };
  featured = next;
  $('.explore').href = '#' + flavours[next].chapter.id;
  select(next);
}
$('.next').addEventListener('click', () => step(1));
$('.prev').addEventListener('click', () => step(-1));

const smooth = f => f*f*(3-2*f);
const hero = $('.hero');
function followScroll() {
  const rect = hero.getBoundingClientRect();
  const distance = -rect.top / rect.height;
  const position = Math.min(flavours.length, Math.max(0, distance));
  chapter = Math.round(position);
  // Each gap between chapters is a turn. Swap the print while the seam faces us.
  const fraction = position % 1;
  scrollTurn = smooth(Math.min(1, Math.max(0, (fraction - .12) / .76)));
  if (chapter > 0) buttonTurn = null;
  select(chapter ? chapter - 1 : featured);
}
// Keep keyboard focus above the sticky illustration on small screens.
showcase.addEventListener('focusin', e => {
  const section = e.target.closest('.chapter');
  if (section && e.target.matches(':focus-visible') && matchMedia('(max-width: 739px)').matches) {
    section.scrollIntoView({behavior:'instant'});
  }
});
window.addEventListener('scroll', followScroll, {passive:true});
window.addEventListener('resize', followScroll);
followScroll();

const target = { x: 0, y: 0 };
let x = 0, y = 0;
function tilt(e) {
  target.x = 2 * e.clientX / window.innerWidth - 1;
  target.y = 2 * e.clientY / window.innerHeight - 1;
}
showcase.addEventListener('pointermove', tilt, {passive:true});
showcase.addEventListener('pointerdown', tilt, {passive:true});
function centre() { target.x = target.y = 0; }
showcase.addEventListener('pointerleave', centre);
showcase.addEventListener('pointercancel', centre);
showcase.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') centre(); });

let paused = false;
let visible = false;
let starting = false;
let render;
let size;
const measure = () => {
  size = {width:canvas.clientWidth, height:canvas.clientHeight, dpr:Math.min(2, devicePixelRatio || 1)};
};
new ResizeObserver(measure).observe(canvas);
window.addEventListener('resize', measure);
measure();
let frame;
let lastTime;
let elapsed = 0;
const moving = () => !reduced && !paused;
const playing = () => moving() && visible && !document.hidden;

function animate(time) {
  if (!playing()) return;
  const dt = lastTime ? Math.min(80,time-lastTime)/1000 : 0;
  lastTime = time;
  elapsed += dt;
  const blend = 1 - Math.exp(-7 * dt);
  x += (target.x - x)*blend;
  y += (target.y - y)*blend;
  let turn = scrollTurn;
  let label = active;
  if (buttonTurn) {
    const t = Math.max(0, (time - buttonTurn.start) / 770);
    if (t < .5) label = buttonTurn.from;
    if (t < 1) turn += buttonTurn.direction * smooth(t);
    else buttonTurn = null;
  }
  render(label,turn*2*Math.PI,x,y,elapsed,size);
  frame = requestAnimationFrame(animate);
}

async function start() {
  starting = true;
  // Give the HTML, type and PNG the first paint, even with a warm module cache.
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  if (!playing()) { starting = false; return; }
  const logo = $('.brand img');
  const names = flavours.map(f => f.name);
  try {
    await logo.decode();
    if (canvas.transferControlToOffscreen && window.Worker && window.createImageBitmap) {
      const mark = document.createElement('canvas');
      mark.width = 854;
      mark.height = 284;
      mark.getContext('2d').drawImage(logo,0,0,854,284);
      const bitmap = await createImageBitmap(mark);
      const worker = new Worker('./renderer-worker.js',{type:'module'});
      const offscreen = canvas.transferControlToOffscreen();
      function unavailable() {
        worker.terminate();
        render = null;
        cancelAnimationFrame(frame);
        showPoster();
      }
      worker.onerror = unavailable;
      // Allow one render in flight, dropping stale pointer positions on slower GPUs.
      let busy = false;
      worker.onmessage = ({data}) => {
        if (data === 'ready') {
          render = (...args) => {
            if (busy) return;
            busy = true;
            worker.postMessage(args);
          };
          syncMotion();
        } else if (data === 'drawn') {
          busy = false;
          // The worker's reply can beat the GPU. The 1px placeholder changes
          // size only once the browser has presented the first actual frame.
          if (playing() && canvas.width > 1) display.classList.add('live');
        } else {
          unavailable();
        }
      };
      worker.postMessage({canvas:offscreen, names, logo:bitmap}, [offscreen, bitmap]);
    } else {
      const [{makeRenderer}] = await Promise.all([
        import('./can.js'),document.fonts.load('86px Anton'),document.fonts.load('900 32px "DM Sans"')
      ]);
      const draw = await makeRenderer(canvas, names, logo);
      if (!draw) return;
      render = (...args) => {
        draw(...args);
        display.classList.add('live');
      };
      syncMotion();
    }
  } catch {
    showPoster();
  }
}
function showPoster() {
  poster.src = 'art/can-' + flavours[active].fruit + '.png';
  display.classList.remove('live');
}
function syncMotion() {
  cancelAnimationFrame(frame);
  lastTime = null;
  document.documentElement.classList.toggle('animated', moving());
  display.classList.toggle('resting', !playing());
  motion.hidden = reduced;
  if (!moving()) {
    buttonTurn = null;
    showPoster();
  }
  if (!playing()) return;
  if (render) frame = requestAnimationFrame(animate);
  else if (!starting) start();
}

motion.addEventListener('click', () => {
  paused = !paused;
  motion.setAttribute('aria-label', paused ? 'Play animation' : 'Pause animation');
  motion.querySelector('path').setAttribute('d', paused ? 'M7 5L18 12 7 19Z' : 'M8 6v12M16 6v12');
  syncMotion();
});
motionPreference.addEventListener('change', event => {
  reduced = event.matches;
  syncMotion();
});
document.addEventListener('visibilitychange', syncMotion);
canvas.addEventListener('webglcontextlost', e => {
  e.preventDefault();
  cancelAnimationFrame(frame);
  showPoster();
});
canvas.addEventListener('webglcontextrestored', syncMotion);
new IntersectionObserver(([entry]) => {
  visible = entry.intersectionRatio >= .001;
  syncMotion();
}, {threshold:.001}).observe(canvas);

const reveal = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.isIntersecting) {
      entry.target.classList.add('seen');
      reveal.unobserve(entry.target);
    }
  }
}, {threshold: .14});
document.querySelectorAll('.process li').forEach(item => reveal.observe(item));
