const chapters = [
  ['前期洞察', 462, [
    ['项目背景', 490], ['前期调研', 1082, [
      ['第一轮：以普通用户视角进行体验走查', 1150],
      ['第二轮：以体验设计师视角进行专业走查', 2216]
    ]], ['用户调研', 3487], ['竞品分析', 4289], ['总目标与策略', 7121]
  ]],
  ['订单列表页设计执行', 7863.56, [
    ['信息怎么组织', 8301.56], ['状态怎么分类', 10319.56], ['卡片怎么呈现', 12055.21, [
      ['方案一 ·任务导向型', 12729.21], ['方案二·订单兼容型', 14657.21],
      ['基于取件地点聚合信息', 17020.21]
    ]], ['收货后快捷核验', 17723.21]
  ]],
  ['物流详情页设计执行', 18510.21, [
    ['进度颗粒度细化', 18948.21], ['信息结构模块化', 19791.21], ['体验闭环', 21957.21]
  ]],
  ['复盘总结', 24154.21, [
    ['设计反思', 24182.21, [['效果验证', 24250.21], ['落地优先级', 24588.21]]],
    ['新的发现', 24834.21, [['完整经历', 25098.21], ['后续优化', 27448.21]]],
    ['我的感悟', 28068.21]
  ]]
];

const page = document.querySelector('main');
const sidebar = document.querySelector('#sidebar');
const menu = document.querySelector('#menu');
const nav = sidebar.querySelector('nav');
const anchors = [];
const motion = matchMedia('(prefers-reduced-motion: reduce)');

const mobileNav = matchMedia('(max-width: 760px)');
function setSidebar(open) {
  sidebar.hidden = !open;
  menu.setAttribute('aria-expanded', open);
  const action = open ? '收起目录' : '展开目录';
  menu.textContent = mobileNav.matches ? '目录' : action;
  menu.setAttribute('aria-label', action);
}
const directory = document.querySelector('#directory');
setSidebar(false);
mobileNav.addEventListener('change', () => setSidebar(!sidebar.hidden));
menu.onclick = () => setSidebar(sidebar.hidden);
document.addEventListener('click', event => {
  if (!sidebar.hidden && !directory.contains(event.target)) setSidebar(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !sidebar.hidden && !dialog.open) {
    setSidebar(false);
    menu.focus();
  }
});

function track(control, id, y, group) {
  const target = document.createElement('span');
  target.className = 'anchor';
  target.id = id;
  target.style.setProperty('--y', y);
  target.setAttribute('aria-hidden', 'true');
  page.append(target);
  anchors.push({ control, target, group, y });
  return target;
}

function addLinks(parent, items, prefix, group, nested = false) {
  items.forEach(([label, y, children], index) => {
    const link = document.createElement('a');
    const id = prefix + '-' + (index + 1);
    link.href = '#' + id;
    link.textContent = label;
    if (nested) link.className = 'sub';
    parent.append(link);
    const target = track(link, id, y, group);
    link.addEventListener('click', event => {
      event.preventDefault();
      history.replaceState(null, '', link.hash);
      setSidebar(false);
      menu.focus({ preventScroll: true });
      target.scrollIntoView({ behavior: motion.matches ? 'instant' : 'smooth' });
    });
    if (children) {
      const level = document.createElement('div');
      level.className = 'directory-level-3';
      parent.append(level);
      addLinks(level, children, id, group, true);
    }
  });
}

chapters.forEach(([label, y, items], index) => {
  const group = document.createElement('details');
  const heading = document.createElement('summary');
  heading.textContent = label;
  group.append(heading);
  nav.append(group);
  const id = 'chapter-' + (index + 1);
  track(heading, id, y, group);
  const level = document.createElement('div');
  level.className = 'directory-level-2';
  group.append(level);
  addLinks(level, items, id, group);
});

let previous;
function syncNavigation() {
  let active;
  const atEnd = Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight;
  for (const record of anchors) {
    if (atEnd || record.target.getBoundingClientRect().top <= 56) active = record;
    else break;
  }
  const control = active?.group.open ? active.control : active?.group.querySelector('summary');
  if (previous !== control) {
    previous?.removeAttribute('aria-current');
    control?.setAttribute('aria-current', 'location');
    previous = control;
  }
}
addEventListener('scroll', syncNavigation, { passive: true });
nav.addEventListener('toggle', syncNavigation, true);
addEventListener('resize', syncNavigation);
syncNavigation();
document.getElementById(location.hash.slice(1))?.scrollIntoView();

const dialog = document.querySelector('dialog');
const photo = dialog.querySelector('img');
const pointers = new Map();
let scale, x, y, moved;
function paint() { photo.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + scale + ')'; }
function zoom(next, oldPoint, point = oldPoint) {
  next = Math.max(1, Math.min(9, next));
  const ratio = next / scale;
  x = point.x - innerWidth / 2 - (oldPoint.x - innerWidth / 2 - x) * ratio;
  y = point.y - innerHeight / 2 - (oldPoint.y - innerHeight / 2 - y) * ratio;
  scale = next;
  if (scale === 1) x = y = 0;
  paint();
}
function pointOf(event) { return { x: event.clientX, y: event.clientY }; }
function midpoint(a, b) { return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
function distance(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

document.addEventListener('click', event => {
  const trigger = event.target.closest('[data-image]');
  if (!trigger || event.defaultPrevented) return;
  scale = 1;
  x = y = 0;
  photo.src = trigger.dataset.image;
  photo.alt = trigger.getAttribute('aria-label');
  paint();
  dialog.showModal();
});
dialog.addEventListener('wheel', event => {
  event.preventDefault();
  zoom(scale * Math.exp(-event.deltaY * 0.002), pointOf(event));
}, { passive: false });
dialog.addEventListener('pointerdown', event => {
  if (event.button !== 0) return;
  if (!pointers.size) moved = false;
  if (pointers.size >= 2) return;
  dialog.setPointerCapture(event.pointerId);
  const point = pointOf(event);
  pointers.set(event.pointerId, { start: point, last: point, time: performance.now() });
  if (pointers.size === 2) moved = true;
});
dialog.addEventListener('pointermove', event => {
  const pointer = pointers.get(event.pointerId);
  if (!pointer) return;
  const point = pointOf(event);
  const other = [...pointers.values()].find(value => value !== pointer);
  if (other) {
    const oldDistance = distance(pointer.last, other.last);
    if (oldDistance > 0) zoom(scale * distance(point, other.last) / oldDistance,
      midpoint(pointer.last, other.last), midpoint(point, other.last));
  } else if (moved || distance(pointer.start, point) > 4) {
    const previousPoint = moved ? pointer.last : pointer.start;
    moved = true;
    x += point.x - previousPoint.x;
    y += point.y - previousPoint.y;
    paint();
  }
  pointer.last = point;
});
dialog.addEventListener('pointerup', event => {
  const pointer = pointers.get(event.pointerId);
  pointers.delete(event.pointerId);
  if (pointer && !moved && performance.now() - pointer.time < 500) dialog.close();
});
dialog.addEventListener('pointercancel', event => pointers.delete(event.pointerId));
dialog.addEventListener('close', () => pointers.clear());

for (const strip of document.querySelectorAll('.strip')) {
  let drag;
  let ignoreClick = false;
  strip.addEventListener('pointerdown', event => {
    ignoreClick = false;
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    drag = { id: event.pointerId, start: event.clientX, scroll: strip.scrollLeft };
  });
  strip.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    const delta = event.clientX - drag.start;
    if (!ignoreClick && Math.abs(delta) < 5) return;
    ignoreClick = true;
    strip.setPointerCapture(event.pointerId);
    strip.classList.add('dragging');
    strip.scrollLeft = drag.scroll - delta;
  });
  function finishDrag() {
    drag = undefined;
    strip.classList.remove('dragging');
  }
  addEventListener('pointerup', finishDrag);
  strip.addEventListener('pointercancel', finishDrag);
  strip.addEventListener('click', event => {
    if (ignoreClick) event.preventDefault();
    ignoreClick = false;
  });
  const frame = document.createElement('div');
  frame.className = 'strip-frame';
  frame.style.cssText = strip.style.cssText;
  strip.removeAttribute('style');
  strip.before(frame);
  frame.append(strip);

  const slider = document.createElement('input');
  slider.type = 'range';
  slider.className = 'strip-slider';
  slider.setAttribute('aria-label', strip.getAttribute('aria-label'));
  slider.min = 0;
  slider.step = 'any';
  frame.append(slider);

  function syncSlider() {
    slider.max = Math.max(0, strip.scrollWidth - strip.clientWidth);
    slider.value = strip.scrollLeft;
    slider.style.setProperty('--thumb-width', (100 * strip.clientWidth / Math.max(1, strip.scrollWidth)) + '%');
  }
  slider.addEventListener('input', () => { strip.scrollLeft = slider.valueAsNumber; });
  strip.addEventListener('scroll', syncSlider, { passive: true });
  strip.querySelector('img').addEventListener('load', syncSlider);
  new ResizeObserver(syncSlider).observe(strip);
  syncSlider();
}

const thumb = document.createElement('div');
thumb.id = 'scroll-thumb';
thumb.setAttribute('aria-hidden', 'true');
document.body.append(thumb);
let thumbTravel = 0;
let scrollRange = 0;
let startDrag;
function updateThumb() {
  const total = document.documentElement.scrollHeight;
  scrollRange = Math.max(0, total - innerHeight);
  const size = Math.max(32, innerHeight * innerHeight / total);
  thumbTravel = innerHeight - size;
  thumb.hidden = scrollRange === 0;
  thumb.style.height = size + 'px';
  thumb.style.transform = 'translateY(' + (scrollRange ? scrollY / scrollRange * thumbTravel : 0) + 'px)';
}
thumb.addEventListener('pointerdown', event => {
  if (event.button !== 0) return;
  thumb.setPointerCapture(event.pointerId);
  startDrag = { y: event.clientY, scroll: scrollY };
});
thumb.addEventListener('pointermove', event => {
  if (!startDrag || !thumbTravel) return;
  scrollTo(0, startDrag.scroll + (event.clientY - startDrag.y) * scrollRange / thumbTravel);
});
thumb.addEventListener('lostpointercapture', () => { startDrag = undefined; });
addEventListener('scroll', updateThumb, { passive: true });
addEventListener('resize', updateThumb);
new ResizeObserver(updateThumb).observe(page);
updateThumb();

