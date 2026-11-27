/* =========================================================
   memories.js — แกลเลอรีรูปภาพ + วิดีโอ ความทรงจำ (STEP 2)
   รายการรูป/วิดีโอแก้ที่ js/config.js → memories
   ========================================================= */
(function () {
  'use strict';

  const HBD = (window.HBD = window.HBD || {});
  const items = (HBD.CONFIG.memories || []).filter(Boolean);

  const grid = document.getElementById('memoryGrid');
  const lb = document.getElementById('lightbox');
  const lbMedia = document.getElementById('lbMedia');
  const lbCap = document.getElementById('lbCaption');
  const lbCount = document.getElementById('lbCount');
  let current = -1;
  let built = false;

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function placeholder(item) {
    const p = el('div', 'media-missing');
    p.appendChild(HBD.FX.svgIcon(item.type === 'image' ? 'i-photo' : 'i-film'));
    p.appendChild(el('span', '', 'ใส่ไฟล์ที่'));
    p.appendChild(el('code', '', item.src || ('YouTube: ' + item.id)));
    return p;
  }

  function thumbSrc(item) {
    if (item.type === 'image') return item.src;
    if (item.type === 'video') return item.poster || '';
    if (item.type === 'youtube') return 'https://img.youtube.com/vi/' + encodeURIComponent(item.id) + '/hqdefault.jpg';
    return '';
  }

  function buildThumb(item, holder) {
    const src = thumbSrc(item);
    if (item.type === 'video' && !src) {
      // ไม่มี poster → ใช้เฟรมแรกของวิดีโอ
      const v = document.createElement('video');
      v.muted = true; v.playsInline = true; v.preload = 'metadata';
      v.src = item.src + '#t=0.5';
      v.addEventListener('error', () => { holder.innerHTML = ''; holder.appendChild(placeholder(item)); }, { once: true });
      holder.appendChild(v);
      return;
    }
    const img = new Image();
    img.alt = item.caption || '';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.addEventListener('error', () => {
      if (item.type === 'video') {
        // poster หาย → ลองเฟรมแรกของวิดีโอ
        holder.innerHTML = '';
        buildThumb({ ...item, poster: '' }, holder);
      } else {
        holder.innerHTML = '';
        holder.appendChild(placeholder(item));
      }
    }, { once: true });
    img.src = src;
    holder.appendChild(img);
  }

  function build() {
    if (built) return;
    built = true;
    grid.innerHTML = '';
    items.forEach((item, i) => {
      const card = el('button', 'polaroid');
      card.type = 'button';
      card.style.setProperty('--r', ((i % 2 ? 1 : -1) * (1 + (i * 37) % 3)) + 'deg');
      card.style.setProperty('--d', (i * 0.07) + 's');
      card.setAttribute('aria-label', (item.type === 'image' ? 'ดูรูป: ' : 'ดูวิดีโอ: ') + (item.caption || ''));
      const frame = el('div', 'polaroid-frame');
      buildThumb(item, frame);
      if (item.type !== 'image') {
        const play = el('span', 'play-badge');
        play.appendChild(HBD.FX.svgIcon('i-play'));
        frame.appendChild(play);
      }
      card.appendChild(frame);
      const cap = el('div', 'polaroid-cap');
      cap.appendChild(el('span', 'cap-text', item.caption || ''));
      if (item.date) cap.appendChild(el('span', 'cap-date', item.date));
      card.appendChild(cap);
      card.addEventListener('click', () => { HBD.Audio.play('soft'); open(i); });
      grid.appendChild(card);
    });
    document.getElementById('memoryCount').textContent =
      items.filter((x) => x.type === 'image').length + ' รูป · ' + items.filter((x) => x.type !== 'image').length + ' วิดีโอ';
  }

  /* ---------- Lightbox ---------- */
  function stopMedia() {
    const v = lbMedia.querySelector('video');
    if (v) { v.pause(); v.removeAttribute('src'); v.load(); }
    lbMedia.innerHTML = '';
    HBD.Audio.mediaPause(false);
  }

  function render() {
    stopMedia();
    const item = items[current];
    let node;
    if (item.type === 'image') {
      node = new Image();
      node.alt = item.caption || '';
      node.addEventListener('error', () => { lbMedia.innerHTML = ''; lbMedia.appendChild(placeholder(item)); }, { once: true });
      node.src = item.src;
    } else if (item.type === 'video') {
      node = document.createElement('video');
      node.controls = true;
      node.playsInline = true;
      node.preload = 'metadata';
      if (item.poster) node.poster = item.poster;
      node.addEventListener('error', () => { lbMedia.innerHTML = ''; lbMedia.appendChild(placeholder(item)); }, { once: true });
      node.addEventListener('play', () => HBD.Audio.mediaPause(true));
      node.addEventListener('pause', () => HBD.Audio.mediaPause(false));
      node.addEventListener('ended', () => HBD.Audio.mediaPause(false));
      node.src = item.src;
      node.play().catch(() => {});
    } else {
      node = document.createElement('iframe');
      node.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(item.id) + '?autoplay=1&rel=0&playsinline=1';
      node.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      node.allowFullscreen = true;
      node.title = item.caption || 'video';
      HBD.Audio.mediaPause(true);
    }
    lbMedia.appendChild(node);
    lbCap.textContent = (item.caption || '') + (item.date ? '  ·  ' + item.date : '');
    lbCount.textContent = (current + 1) + ' / ' + items.length;
  }

  function open(i) {
    current = i;
    lb.hidden = false;
    requestAnimationFrame(() => lb.classList.add('is-open'));
    render();
  }
  function close() {
    stopMedia();
    lb.classList.remove('is-open');
    setTimeout(() => { lb.hidden = true; }, 250);
    current = -1;
  }
  function step(d) {
    if (current < 0) return;
    HBD.Audio.play('flip');
    current = (current + d + items.length) % items.length;
    render();
  }

  lb.querySelector('.lb-prev').addEventListener('click', () => step(-1));
  lb.querySelector('.lb-next').addEventListener('click', () => step(1));
  lb.querySelectorAll('[data-lb-close]').forEach((b) => b.addEventListener('click', close));
  document.addEventListener('keydown', (e) => {
    if (lb.hidden) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft') step(-1);
    else if (e.key === 'ArrowRight') step(1);
  });
  let sx = null;
  lbMedia.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
  lbMedia.addEventListener('touchend', (e) => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx;
    if (Math.abs(dx) > 50 && !lbMedia.querySelector('video, iframe')) step(dx < 0 ? 1 : -1);
    sx = null;
  });

  HBD.Memories = { enter: build, close, get isOpen() { return !lb.hidden; } };
})();
