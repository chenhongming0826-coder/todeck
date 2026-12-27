'use strict';
const one = s => document.querySelector(s);
const all = s => [...document.querySelectorAll(s)];
const isPolicy = !!one('.legal');
let lang = new URLSearchParams(location.search).get('lang') === 'zh' ? 'zh' : 'en';
const menu = one('#menu');
const text = all('[data-zh]').map(el => [el,el.textContent]);
const labels = all('[data-label-zh]').map(el => [el,el.getAttribute('aria-label')]);
const film = one('#film');
const movie = one('#movie');
const sample = one('#snippet');
const control = one('.replay');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let inView = false;
let manualPause = false;
let current = 'layers';

function closeMenu() {
  menu?.setAttribute('aria-expanded','false');
  one('#nav')?.classList.remove('open');
}
function translate() {
  const english = lang === 'en';
  document.documentElement.lang = english ? 'en' : 'zh-CN';
  document.title = isPolicy
    ? (english ? 'Privacy Policy — ToDeck' : '隐私政策 — ToDeck')
    : (english ? 'ToDeck — Figma to PowerPoint' : 'ToDeck — 从 Figma 到 PowerPoint');
  for (const [el,en] of text) el.textContent = english ? en : el.dataset.zh;
  for (const [el,en] of labels) el.setAttribute('aria-label',english ? en : el.dataset.labelZh);
  one('.locale span').lang = english ? 'zh-CN' : 'en';
  all('[data-language]').forEach(el => el.hidden = el.dataset.language !== lang);
  all('.policy,.home').forEach(a => {
    const path = a.classList.contains('home') ? '../index.html' : 'privacy/index.html';
    a.href = path + (english ? '' : '?lang=zh') + a.hash;
  });
  if (!isPolicy) {
    one('meta[name=description]').content = english
      ? 'Export editable PowerPoint slides from Figma or import a PPTX into Figma Design with ToDeck.'
      : '用 ToDeck 将 Figma 设计导出为可编辑的 PowerPoint 演示文稿，或将 PPTX 导入 Figma Design。';
    if (sample.hasAttribute('src')) loadSample();
  }
}
translate();
one('.locale').addEventListener('click',()=>{
  closeMenu();
  lang = lang === 'zh' ? 'en' : 'zh';
  const url = new URL(location.href);
  if (lang === 'zh') url.searchParams.set('lang','zh');
  else url.searchParams.delete('lang');
  try { history.replaceState(null,'',url); } catch { location.assign(url); return; }
  translate();
});
menu?.addEventListener('click',()=>{
  menu.setAttribute('aria-expanded',String(one('#nav').classList.toggle('open')));
});
document.addEventListener('click',e=>{ if(!menu?.contains(e.target)) closeMenu() });
document.addEventListener('keydown',e=>{ if(e.key==='Escape') closeMenu() });

function syncPlayback() {
  if (inView && !manualPause && !document.hidden && !one('dialog[open]')) {
    sample.play().catch(()=>{});
  } else sample.pause();
}
function loadSample() {
  sample.src = 'assets/'+current+'-'+lang+'.mp4';
  sample.preload = 'auto';
  syncPlayback();
}
function showDialog(id) {
  one(id).showModal();
  sample.pause();
}
if (!isPolicy) {
  const navLinks = all('nav a[href^="#"]');
  function navPosition() {
    const selected = navLinks.filter(a=>one(a.hash).getBoundingClientRect().top <= 130).pop();
    const atBottom = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 3;
    for (const link of navLinks) {
      if (link === (atBottom ? navLinks.at(-1) : selected)) link.setAttribute('aria-current','true');
      else link.removeAttribute('aria-current');
    }
  }
  navPosition();
  window.addEventListener('scroll',navPosition,{passive:true});
  window.addEventListener('resize',navPosition);
  const waves = one('.waves');
  for (let i=0;i<28;i++) {
    const t=i/27;
    const path = document.createElementNS(waves.namespaceURI,'path');
    path.setAttribute('d', 'M-30 '+(120+t*265)+' C260 '+(360+t*32)+' 365 '+(460-t*160)+' 830 385 S1340 '+(246+t*280)+' 1640 '+(70+t*370));
    path.setAttribute('opacity', .28 + .56*Math.sin(t*Math.PI));
    waves.append(path);
  }
  all('[data-film]').forEach(button=>button.addEventListener('click',()=>{
    movie.poster='assets/poster-'+lang+'.png';
    movie.src='assets/film-'+lang+'.mp4';
    showDialog('#film');
    movie.play().catch(()=>{});
  }));
  film.addEventListener('close',()=>{
    movie.pause();
    movie.removeAttribute('src');
    movie.load();
  });
  one('[data-zoom]').addEventListener('click',()=>showDialog('#zoom'));
  one('#release').addEventListener('click',()=>showDialog('#notes'));
  all('dialog').forEach(d=>{
    d.querySelector('.close').addEventListener('click',()=>d.close());
    d.addEventListener('click',e=>{
      const rect=d.getBoundingClientRect();
      if (e.target===d && (e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)) d.close();
    });
    d.addEventListener('close',syncPlayback);
  });
  manualPause = reduced.matches;
  sample.loop = !reduced.matches;
  new IntersectionObserver(entries=>{
    inView = entries[0].isIntersecting;
    if (inView && !sample.hasAttribute('src')) loadSample();
    else syncPlayback();
  },{threshold:0.2}).observe(sample);
  document.addEventListener('visibilitychange',syncPlayback);
  all('[data-example]').forEach(button=>button.addEventListener('click',()=>{
    for(const el of all('[data-example]')){
      const active = button===el;
      el.parentNode.classList.toggle('active',active);
      el.setAttribute('aria-expanded',String(active));
      el.nextElementSibling.hidden = !active;
    }
    current = button.dataset.example;
    manualPause = false;
    loadSample();
  }));
  function updateControl(){
    control.classList.toggle('playing',!sample.paused);
    const en = sample.paused ? 'Play demonstration' : 'Pause demonstration';
    const zh = sample.paused ? '播放演示' : '暂停演示';
    control.setAttribute('aria-label',lang==='en'?en:zh);
  }
  sample.addEventListener('play',updateControl);
  sample.addEventListener('pause',updateControl);
  control.addEventListener('click',()=>{
    manualPause=!sample.paused;
    syncPlayback();
  });
}
