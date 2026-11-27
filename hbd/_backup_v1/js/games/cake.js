/* =========================================================
   GAME 3: BIRTHDAY CAKE — ตกแต่งเค้กวันเกิดแบบ Real-time (SVG)
   ========================================================= */
(function () {
  'use strict';

  const HBD = (window.HBD = window.HBD || {});
  HBD.Games = HBD.Games || [];

  const CREAMS = [
    { id: 'strawberry', name: 'Strawberry Pink', color: '#F9B8CF' },
    { id: 'vanilla',    name: 'Vanilla Cream',   color: '#FFF1DC' },
    { id: 'chocolate',  name: 'Chocolate',       color: '#9A6352' },
    { id: 'matcha',     name: 'Matcha',          color: '#C8E0A8' },
    { id: 'lavender',   name: 'Blueberry Lavender', color: '#D7C8F0' },
    { id: 'peach',      name: 'Peach',           color: '#FFCDB2' }
  ];
  const TOPPINGS = [
    { id: 'strawberries', name: 'Strawberries', icon: 'i-heart' },
    { id: 'sprinkles',    name: 'Sprinkles',    icon: 'i-sparkle' },
    { id: 'cherries',     name: 'Cherries',     icon: 'i-balloon' },
    { id: 'pearls',       name: 'Hearts & Pearls', icon: 'i-heart' },
    { id: 'flowers',      name: 'Flowers',      icon: 'i-flower' }
  ];
  const CANDLES = [
    { id: 'number',   name: 'Number 22',   icon: 'i-star' },
    { id: 'classic',  name: 'Classic x5',  icon: 'i-cake' },
    { id: 'heart',    name: 'Heart Candle', icon: 'i-heart' },
    { id: 'sparkler', name: 'Sparklers',   icon: 'i-sparkle' }
  ];

  const shade = (h, a) => HBD.FX.shade(h, a);
  const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

  /* ---------- SVG builders ---------- */
  function heartD(x, y, s) {
    // หัวใจขนาด s กึ่งกลาง x,y
    const k = s / 24;
    return `M${x} ${y + 9 * k}` +
      `C${x - 2 * k} ${y + 7.4 * k} ${x - 10 * k} ${y + 2.5 * k} ${x - 10 * k} ${y - 3 * k}` +
      `C${x - 10 * k} ${y - 7 * k} ${x - 6 * k} ${y - 9 * k} ${x - 3 * k} ${y - 9 * k}` +
      `C${x - 1.5 * k} ${y - 9 * k} ${x} ${y - 7.5 * k} ${x} ${y - 6 * k}` +
      `C${x} ${y - 7.5 * k} ${x + 1.5 * k} ${y - 9 * k} ${x + 3 * k} ${y - 9 * k}` +
      `C${x + 6 * k} ${y - 9 * k} ${x + 10 * k} ${y - 7 * k} ${x + 10 * k} ${y - 3 * k}` +
      `C${x + 10 * k} ${y + 2.5 * k} ${x + 2 * k} ${y + 7.4 * k} ${x} ${y + 9 * k}Z`;
  }

  let uid = 'c0';
  let uidCounter = 0;

  function flame(x, y, s) {
    const k = s || 1;
    return `<g class="flame"><path d="M${x} ${y - 20 * k}C${x + 7 * k} ${y - 11 * k} ${x + 6 * k} ${y - 2 * k} ${x} ${y}C${x - 6 * k} ${y - 2 * k} ${x - 7 * k} ${y - 11 * k} ${x} ${y - 20 * k}Z" fill="#FFB347"/>` +
      `<path d="M${x} ${y - 12 * k}C${x + 3.5 * k} ${y - 7 * k} ${x + 3 * k} ${y - 2 * k} ${x} ${y - 1 * k}C${x - 3 * k} ${y - 2 * k} ${x - 3.5 * k} ${y - 7 * k} ${x} ${y - 12 * k}Z" fill="#FFF3B0"/></g>` +
      `<circle cx="${x}" cy="${y - 9 * k}" r="${16 * k}" fill="url(#${uid}Glow)"/>`;
  }

  function toppingSVG(id) {
    let out = '';
    const topY = 104;   // ขอบบนชั้นบน
    const midY = 168;   // ขอบบนชั้นล่าง
    if (id === 'strawberries') {
      const xs = [96, 122, 178, 204];
      xs.forEach((x, i) => {
        const y = i % 2 ? topY + 4 : topY + 8;
        out += `<path d="M${x - 9} ${y - 6}Q${x} ${y + 16} ${x + 9} ${y - 6}Q${x} ${y - 12} ${x - 9} ${y - 6}Z" fill="#E53950"/>`;
        out += `<path d="M${x - 6} ${y - 8}l3 -5 3 3 3 -3 3 5z" fill="#5FA05A"/>`;
        out += `<circle cx="${x - 3}" cy="${y}" r="1" fill="#FFE08A"/><circle cx="${x + 3}" cy="${y + 3}" r="1" fill="#FFE08A"/>`;
      });
      [62, 238].forEach((x) => {
        out += `<path d="M${x - 9} ${midY - 4}Q${x} ${midY + 18} ${x + 9} ${midY - 4}Q${x} ${midY - 10} ${x - 9} ${midY - 4}Z" fill="#E53950"/><path d="M${x - 6} ${midY - 6}l3 -5 3 3 3 -3 3 5z" fill="#5FA05A"/>`;
      });
    } else if (id === 'sprinkles') {
      const cols = ['#FF7BAC', '#7EC8E3', '#FFD166', '#B39DDB', '#80CBC4', '#FFFFFF'];
      let seed = 7;
      const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
      for (let i = 0; i < 46; i++) {
        const onTop = i < 22;
        const cx = onTop ? 150 + (rnd() - 0.5) * 120 : 150 + (rnd() - 0.5) * 190;
        const cy = onTop ? topY + 2 + (rnd() - 0.5) * 14 : midY + 2 + (rnd() - 0.5) * 12;
        const rot = Math.round(rnd() * 180);
        out += `<rect x="${cx - 4}" y="${cy - 1.2}" width="8" height="2.4" rx="1.2" fill="${cols[i % cols.length]}" transform="rotate(${rot} ${cx} ${cy})"/>`;
      }
    } else if (id === 'cherries') {
      [100, 150, 200].forEach((x) => {
        const y = topY + 2;
        out += `<path d="M${x} ${y - 9}q4 -14 12 -18" stroke="#5FA05A" stroke-width="2" fill="none"/>`;
        out += `<circle cx="${x}" cy="${y}" r="9" fill="#D7263D"/><circle cx="${x - 3}" cy="${y - 3}" r="2.6" fill="#fff" opacity=".7"/>`;
      });
      [70, 115, 185, 230].forEach((x) => {
        out += `<circle cx="${x}" cy="${midY + 2}" r="6" fill="#D7263D"/><circle cx="${x - 2}" cy="${midY}" r="1.6" fill="#fff" opacity=".7"/>`;
      });
    } else if (id === 'pearls') {
      for (let i = 0; i < 13; i++) {
        const x = 90 + i * 10;
        out += `<circle cx="${x}" cy="${topY + 9 + Math.sin(i) * 1.5}" r="3.4" fill="#FFFDF7" stroke="#E9D9B8" stroke-width=".8"/>`;
      }
      for (let i = 0; i < 19; i++) {
        const x = 58 + i * 10.2;
        out += `<circle cx="${x}" cy="${midY + 9}" r="3.4" fill="#FFFDF7" stroke="#E9D9B8" stroke-width=".8"/>`;
      }
      [[110, topY], [190, topY], [150, topY - 2]].forEach(([x, y]) => {
        out += `<path d="${heartD(x, y, 22)}" fill="#F06C9B"/>`;
      });
    } else if (id === 'flowers') {
      const flower = (x, y, s, col) => {
        let p = '';
        for (let k = 0; k < 5; k++) {
          p += `<ellipse cx="${x}" cy="${y - 5 * s}" rx="${3.6 * s}" ry="${5 * s}" fill="${col}" transform="rotate(${k * 72} ${x} ${y})"/>`;
        }
        return p + `<circle cx="${x}" cy="${y}" r="${2.8 * s}" fill="#FFE08A"/>`;
      };
      out += flower(108, topY + 4, 1.4, '#FF9EC4') + flower(150, topY - 2, 1.7, '#FFFFFF') + flower(192, topY + 4, 1.4, '#FF9EC4');
      out += `<path d="M122 ${topY + 8}q8 -6 14 0M164 ${topY + 8}q8 -6 14 0" stroke="#7DBB72" stroke-width="3" fill="none" stroke-linecap="round"/>`;
      out += flower(64, midY + 2, 1.2, '#FFC0D9') + flower(236, midY + 2, 1.2, '#FFC0D9') + flower(150, midY + 4, 1.1, '#FFFFFF');
    }
    return out;
  }

  function candleSVG(id) {
    let out = '';
    const baseY = 100;
    if (id === 'number') {
      const two = (x) =>
        `<path d="M${x - 13} ${baseY - 40}c0 -12 26 -14 26 2c0 10 -16 18 -24 30h26" fill="none" stroke="#F48FB1" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>` +
        `<path d="M${x - 13} ${baseY - 40}c0 -12 26 -14 26 2c0 10 -16 18 -24 30h26" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-dasharray="4 6" stroke-linecap="round" opacity=".85"/>`;
      out += two(130) + two(172);
      out += `<rect x="129" y="${baseY - 66}" width="2" height="8" fill="#6B3A52"/><rect x="171" y="${baseY - 66}" width="2" height="8" fill="#6B3A52"/>`;
      out += flame(130, baseY - 66, 1) + flame(172, baseY - 66, 1);
    } else if (id === 'classic') {
      [104, 127, 150, 173, 196].forEach((x, i) => {
        const h = 34 + (i === 2 ? 8 : 0);
        out += `<rect x="${x - 4}" y="${baseY - h}" width="8" height="${h}" rx="3" fill="${i % 2 ? '#FFFFFF' : '#FFC0D9'}"/>`;
        out += `<path d="M${x - 4} ${baseY - h + 8}l8 -5M${x - 4} ${baseY - h + 18}l8 -5M${x - 4} ${baseY - h + 28}l8 -5" stroke="${i % 2 ? '#F48FB1' : '#FFFFFF'}" stroke-width="2.4"/>`;
        out += `<rect x="${x - 0.8}" y="${baseY - h - 6}" width="1.6" height="6" fill="#6B3A52"/>`;
        out += flame(x, baseY - h - 6, 0.8);
      });
    } else if (id === 'heart') {
      out += `<rect x="146" y="${baseY - 56}" width="8" height="56" rx="3" fill="#FFF3F8"/>`;
      out += `<path d="M146 ${baseY - 46}l8 -5M146 ${baseY - 34}l8 -5M146 ${baseY - 22}l8 -5M146 ${baseY - 10}l8 -5" stroke="#F48FB1" stroke-width="2.4"/>`;
      out += `<path d="${heartD(150, baseY - 70, 30)}" fill="#F06C9B" stroke="#fff" stroke-width="2"/>`;
      out += `<rect x="149.2" y="${baseY - 86}" width="1.6" height="6" fill="#6B3A52"/>`;
      out += flame(150, baseY - 86, 1);
    } else if (id === 'sparkler') {
      [118, 150, 182].forEach((x, i) => {
        const top = baseY - 62 + (i === 1 ? -10 : 0);
        out += `<line x1="${x}" y1="${baseY}" x2="${x}" y2="${top}" stroke="#B7A27A" stroke-width="2.4"/>`;
        out += `<circle cx="${x}" cy="${top}" r="14" fill="url(#${uid}Glow)"/>`;
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2;
          const x2 = x + Math.cos(a) * 12, y2 = top + Math.sin(a) * 12;
          out += `<line x1="${x}" y1="${top}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#FFD166" stroke-width="1.6" stroke-linecap="round" class="spark" style="animation-delay:${(k * 0.11).toFixed(2)}s"/>`;
        }
        out += `<circle cx="${x}" cy="${top}" r="3.5" fill="#FFF8D6"/>`;
      });
    }
    return out;
  }

  /** สร้าง SVG เค้กจากตัวเลือก (ใช้ซ้ำในหน้า Final ด้วย) */
  function cakeSVG(sel) {
    uid = 'cake' + (++uidCounter);
    const cream = sel.cream ? CREAMS.find((c) => c.id === sel.cream).color : '#F3E0C8';
    const side = sel.cream ? cream : '#EED3B2';
    const topC = shade(cream, 0.3);
    const dark = shade(cream, -0.15);
    const text = (sel.text || '').trim();
    const textColor = sel.cream === 'chocolate' ? '#FFF1DC' : '#C75B86';
    const drip = (x0, x1, y, depth) => {
      let d = `M${x0} ${y}`;
      const n = 8;
      const step = (x1 - x0) / n;
      for (let i = 0; i < n; i++) {
        const xa = x0 + i * step;
        const dep = depth * (0.6 + ((i * 37) % 10) / 20);
        d += `Q${xa + step * 0.25} ${y + dep} ${xa + step * 0.5} ${y + dep * 0.85}Q${xa + step * 0.75} ${y + dep * 0.4} ${xa + step} ${y}`;
      }
      return d + `L${x1} ${y - 8}L${x0} ${y - 8}Z`;
    };
    let dots = '';
    for (let i = 0; i < 17; i++) dots += `<circle cx="${52 + i * 12.25}" cy="246" r="5" fill="${topC}" stroke="${dark}" stroke-width=".6"/>`;
    for (let i = 0; i < 12; i++) dots += `<circle cx="${84 + i * 12}" cy="176" r="4" fill="${topC}" stroke="${dark}" stroke-width=".6"/>`;

    return `<svg viewBox="0 0 300 290" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Birthday cake">
      <defs>
        <radialGradient id="${uid}Glow"><stop offset="0" stop-color="#FFE9A8" stop-opacity=".75"/><stop offset="1" stop-color="#FFE9A8" stop-opacity="0"/></radialGradient>
        <linearGradient id="${uid}Side" x1="0" x2="1"><stop offset="0" stop-color="${shade(side, -0.08)}"/><stop offset=".45" stop-color="${shade(side, 0.12)}"/><stop offset="1" stop-color="${shade(side, -0.12)}"/></linearGradient>
        <linearGradient id="${uid}Plate" x1="0" x2="1"><stop offset="0" stop-color="#F3D29E"/><stop offset=".5" stop-color="#FFF4DE"/><stop offset="1" stop-color="#D9A86C"/></linearGradient>
      </defs>
      <ellipse cx="150" cy="262" rx="130" ry="18" fill="url(#${uid}Plate)"/>
      <ellipse cx="150" cy="258" rx="118" ry="13" fill="#FFFDF8"/>
      <!-- bottom tier -->
      <rect x="44" y="168" width="212" height="82" rx="10" fill="url(#${uid}Side)"/>
      <ellipse cx="150" cy="168" rx="106" ry="14" fill="${topC}"/>
      ${sel.cream ? `<path d="${drip(44, 256, 170, 20)}" fill="${topC}"/>` : ''}
      ${text ? `<text x="150" y="226" text-anchor="middle" font-family="'Great Vibes','Charm',cursive" font-size="${text.length > 16 ? 20 : 26}" fill="${textColor}">${esc(text)}</text>` : ''}
      <!-- top tier -->
      <rect x="80" y="104" width="140" height="70" rx="9" fill="url(#${uid}Side)"/>
      <ellipse cx="150" cy="104" rx="70" ry="11" fill="${topC}"/>
      ${sel.cream ? `<path d="${drip(80, 220, 106, 16)}" fill="${topC}"/>` : ''}
      <path d="M86 140h128" stroke="${shade(side, 0.25)}" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round" opacity=".8"/>
      ${dots}
      ${sel.candle ? candleSVG(sel.candle) : ''}
      ${sel.topping ? toppingSVG(sel.topping) : ''}
    </svg>`;
  }

  HBD.CakeArt = { svg: cakeSVG, CREAMS, TOPPINGS, CANDLES };

  let alive = false;

  HBD.Games.push({
    id: 'cake',
    order: 3,
    title: 'Birthday Cake',
    desc: 'ออกแบบเค้กวันเกิดในฝัน เลือกสีครีม ท็อปปิ้ง และเทียนได้ตามใจ',
    icon: 'i-cake',
    subIcons: ['i-heart', 'i-sparkle', 'i-star'],
    artBg: 'linear-gradient(135deg,#FFE0B8 0%,#F7A6C4 100%)',
    goal: 'เลือกให้ครบ 3 อย่าง แล้วกด FINISH CAKE',
    howTo: [
      'เลือกสีครีมที่ชอบ (ดูผลบนเค้กได้ทันที)',
      'เลือกท็อปปิ้งตกแต่งหน้าเค้ก',
      'เลือกแบบเทียนวันเกิด และพิมพ์ข้อความบนเค้กได้',
      'เมื่อพอใจแล้วกด FINISH CAKE เพื่อผ่านด่าน'
    ],

    start(stage, api) {
      alive = true;
      const sel = { cream: null, topping: null, candle: null, text: 'Happy Birthday Ploy' };
      const layout = document.createElement('div');
      layout.className = 'cake-layout';
      layout.innerHTML = `
        <div class="cake-preview">
          <div class="cake-svg"></div>
          <p class="cake-caption">ตัวอย่างเค้กแบบ Real-time</p>
        </div>
        <div class="cake-options">
          <div class="opt-group" data-group="cream"><h4><span style="color:inherit;font-size:inherit"><i class="opt-step">1</i>สีครีม</span><span class="opt-val">ยังไม่ได้เลือก</span></h4><div class="opt-list"></div></div>
          <div class="opt-group" data-group="topping"><h4><span style="color:inherit;font-size:inherit"><i class="opt-step">2</i>ท็อปปิ้ง</span><span class="opt-val">ยังไม่ได้เลือก</span></h4><div class="opt-list"></div></div>
          <div class="opt-group" data-group="candle"><h4><span style="color:inherit;font-size:inherit"><i class="opt-step">3</i>เทียน</span><span class="opt-val">ยังไม่ได้เลือก</span></h4><div class="opt-list"></div></div>
          <div class="opt-group"><h4><span style="color:inherit;font-size:inherit">ข้อความบนเค้ก</span><span>ไม่เกิน 22 ตัวอักษร</span></h4>
            <input class="cake-text-input" type="text" maxlength="22" aria-label="ข้อความบนเค้ก">
          </div>
          <div class="cake-actions">
            <button class="btn btn-ghost" type="button" data-act="random"><svg><use href="#i-sparkle"/></svg> สุ่มให้หน่อย</button>
            <button class="btn btn-primary" type="button" data-act="finish"><svg><use href="#i-check"/></svg> FINISH CAKE</button>
          </div>
        </div>`;
      stage.appendChild(layout);

      const preview = layout.querySelector('.cake-svg');
      const input = layout.querySelector('.cake-text-input');
      input.value = sel.text;

      const groups = {
        cream: { items: CREAMS, el: layout.querySelector('[data-group="cream"]') },
        topping: { items: TOPPINGS, el: layout.querySelector('[data-group="topping"]') },
        candle: { items: CANDLES, el: layout.querySelector('[data-group="candle"]') }
      };

      const done = () => ['cream', 'topping', 'candle'].filter((k) => sel[k]).length;

      function render() {
        preview.innerHTML = cakeSVG(sel);
        Object.entries(groups).forEach(([key, g]) => {
          const item = g.items.find((x) => x.id === sel[key]);
          g.el.querySelector('.opt-val').textContent = item ? item.name : 'ยังไม่ได้เลือก';
          g.el.classList.toggle('is-done', !!item);
          g.el.querySelectorAll('[data-id]').forEach((b) => {
            const on = b.dataset.id === sel[key];
            b.classList.toggle('is-selected', on);
            b.setAttribute('aria-pressed', on ? 'true' : 'false');
          });
        });
        api.hud([['Steps', done() + '/3']]);
      }

      Object.entries(groups).forEach(([key, g]) => {
        const list = g.el.querySelector('.opt-list');
        g.items.forEach((item) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.dataset.id = item.id;
          if (key === 'cream') {
            b.className = 'swatch';
            b.style.background = `radial-gradient(circle at 35% 30%, ${shade(item.color, 0.4)}, ${item.color})`;
            b.title = item.name;
            b.setAttribute('aria-label', item.name);
          } else {
            b.className = 'chip-opt';
            b.innerHTML = `<svg><use href="#${item.icon}"/></svg>`;
            b.append(item.name);
          }
          b.addEventListener('click', () => {
            sel[key] = item.id;
            api.play(key === 'cream' ? 'flip' : 'catch');
            render();
            HBD.FX.sparkleEl(preview, 6);
          });
          list.appendChild(b);
        });
      });

      input.addEventListener('input', () => { sel.text = input.value; render(); });

      layout.querySelector('[data-act="random"]').addEventListener('click', () => {
        const pickOne = (arr) => arr[Math.floor(Math.random() * arr.length)].id;
        sel.cream = pickOne(CREAMS);
        sel.topping = pickOne(TOPPINGS);
        sel.candle = pickOne(CANDLES);
        api.play('match');
        render();
        HBD.FX.sparkleEl(preview, 10);
      });

      layout.querySelector('[data-act="finish"]').addEventListener('click', () => {
        if (!alive) return;
        const missing = [];
        if (!sel.cream) missing.push('สีครีม');
        if (!sel.topping) missing.push('ท็อปปิ้ง');
        if (!sel.candle) missing.push('เทียน');
        if (missing.length) {
          api.play('wrong');
          HBD.FX.toast('ยังขาด: ' + missing.join(', ') + ' นะ');
          return;
        }
        // เก็บเค้กไว้แสดงในหน้า Final Surprise
        try { localStorage.setItem('hbd-ploy-22:cake', JSON.stringify(sel)); } catch (e) { /* ignore */ }
        const extra = document.createElement('div');
        extra.className = 'result-cake';
        extra.innerHTML = cakeSVG(sel);
        api.finish({
          passed: true,
          message: 'เค้กสวยมาก! ขออธิษฐานแล้วเป่าเทียนในใจได้เลยนะ',
          stats: [
            { label: 'ครีม', value: CREAMS.find((x) => x.id === sel.cream).name },
            { label: 'ท็อปปิ้ง', value: TOPPINGS.find((x) => x.id === sel.topping).name },
            { label: 'เทียน', value: CANDLES.find((x) => x.id === sel.candle).name }
          ],
          extra
        });
      });

      render();
    },

    stop() { alive = false; }
  });
})();
