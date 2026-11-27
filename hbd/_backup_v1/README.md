# Happy Birthday Ploy 22 🎂

เว็บไซต์อวยพรวันเกิดแบบ Interactive Mini Game สำหรับ **พลอย วารี ลั่นทมทอง (Ploy Varee Lantamthong)**
วันเกิด 28 November 2026 · อายุครบ 22 ปี

---

## วิธีเปิดใช้งาน

1. ดับเบิลคลิกไฟล์ `index.html` เพื่อเปิดด้วย Browser (Chrome, Edge, Safari, Firefox) ได้ทันที
2. ไม่ต้องติดตั้งอะไรเพิ่ม ไม่มี Backend / PHP / ฐานข้อมูล
3. ถ้าต้องการส่งให้คนอื่นเปิดผ่านลิงก์ ให้อัปโหลดทั้งโฟลเดอร์ขึ้น Static Hosting ฟรี เช่น GitHub Pages, Netlify หรือ Vercel

> ฟอนต์โหลดจาก Google Fonts ถ้าเปิดแบบออฟไลน์ เว็บยังทำงานครบ แต่จะใช้ฟอนต์สำรองของเครื่องแทน

---

## ลำดับการใช้งาน

1. **Welcome** — กล่องของขวัญสีชมพู กด `OPEN YOUR GIFT` (เพลงจะเริ่มเล่นหลังจากกดปุ่มนี้เท่านั้น)
2. **Birthday Letter** — การ์ดจดหมายอวยพร กด `LET'S PLAY`
3. **Game Center** — เกม 5 เกม ปลดล็อกตามลำดับ (Locked / Ready / Completed)
4. **Mini Games** — ทุกเกมมีหน้าเริ่ม วิธีเล่น ปุ่มเริ่ม ผลลัพธ์ ปุ่มเล่นใหม่ และปุ่มกลับ Game Center
5. **Random Reward** — ผ่านแต่ละเกมได้สุ่มรางวัล 1 ครั้ง
6. **Grand Prize** — ผ่านครบ 5 เกมแล้ว Lucky Wheel จะปลดล็อก หมุนได้ครั้งเดียว
7. **Final Surprise** — หน้าจอฉลองเต็มจอ พร้อม Confetti และคำอวยพร

| # | เกม | เงื่อนไขผ่าน |
|---|-----|-------------|
| 1 | Memory Love | จับคู่การ์ด 12 ใบ (6 คู่) ให้ครบ — สุ่มตำแหน่งทุกครั้ง มีจับเวลา |
| 2 | Pop the Hearts | กดเก็บหัวใจให้ได้ 20 คะแนนภายใน 30 วินาที (หัวใจทอง +2) |
| 3 | Birthday Cake | เลือกครีม + ท็อปปิ้ง + เทียน แล้วกด FINISH CAKE |
| 4 | Catch the Stars | เก็บ 15 คะแนนภายใน 40 วินาที · Mouse / Keyboard (← → หรือ A D) / Touch · Level เพิ่มทุก 8 วินาที |
| 5 | Birthday Quiz | 5 ข้อ ตอบถูกอย่างน้อย 4 ข้อ พร้อมหน้าสรุปผล |

---

## ระบบรางวัลกันการรับซ้ำ

- รางวัลถูก **สุ่มและบันทึกลง LocalStorage ทันทีที่ผ่านเกม** ก่อนแสดง Animation
  ถ้า Refresh หรือปิด Browser ระหว่างเปิดรางวัล กล่องรางวัลจะยังรอให้เปิดอยู่ที่ Game Center (ผลเดิม ไม่สุ่มใหม่)
- 1 เกมได้รางวัลได้ 1 ครั้งเท่านั้น เล่นซ้ำได้ แต่รับรางวัลซ้ำไม่ได้
- รางวัลจากแต่ละเกมจะพยายามไม่ซ้ำกัน
- ผลวงล้อ Grand Prize ถูกบันทึก **ก่อน** วงล้อเริ่มหมุน จึงสุ่มใหม่ไม่ได้
- ระบบอ่านค่าล่าสุดจาก LocalStorage ก่อนให้รางวัลทุกครั้ง ป้องกันการเปิดหลายแท็บแล้วรับซ้ำ

> ข้อมูลเก็บแยกตาม Browser/เครื่อง ถ้าเปิดคนละเครื่องหรือโหมดไม่ระบุตัวตน จะเริ่มใหม่

---

## การปรับแต่ง (Customize)

| สิ่งที่ต้องการแก้ | ไฟล์ |
|------------------|------|
| ข้อความจดหมาย | `index.html` (ส่วนที่มี `data-edit`) — หรือเปิด `index.html?edit=1` แล้วกด "แก้ไขจดหมาย" บนหน้าเว็บ (บันทึกในเบราว์เซอร์นั้น) |
| รางวัลประจำเกม (6 รายการ) | `js/reward.js` → `REWARDS` |
| รางวัลวงล้อ (8 รายการ) | `js/wheel.js` → `GRAND_PRIZES` |
| คำถาม Quiz | `js/games/quiz.js` → `QUESTIONS` (`answer` = ลำดับคำตอบที่ถูก เริ่มที่ 0) |
| คำอวยพรหน้า Final | `index.html` → `.final-wish` |
| สีธีม | `css/style.css` → `:root` |

### รีเซ็ตความคืบหน้า (สำหรับผู้จัดทำทดสอบก่อนส่ง)

ที่ท้ายหน้า Game Center กด **"รีเซ็ตความคืบหน้าทั้งหมด"** แล้วยืนยัน
(หรือลบ LocalStorage key `hbd-ploy-22:v1` ใน DevTools) — ข้อความจดหมายที่แก้ไว้จะยังอยู่

---

## เสียง

เสียงทั้งหมดสร้างสดด้วย **Web Audio API** (ไม่มีไฟล์เสียง จึงไม่มีปัญหาลิขสิทธิ์)

- Background Music: ทำนอง Happy Birthday (Public Domain) แบบกล่องดนตรี
- Button Click, Game Success, Reward Reveal, Wheel Spin (tick), Birthday Celebration ฯลฯ
- ปุ่มมุมขวาบน: เปิด/ปิด **เพลง** และ **เสียงเอฟเฟกต์** แยกกัน (จำค่าไว้)
- ไม่มีการเล่นเพลงอัตโนมัติ จะเริ่มหลังผู้ใช้กดครั้งแรกเท่านั้น

---

## โครงสร้างไฟล์

```
├── index.html            หน้าเว็บทั้งหมด (Single Page) + SVG icons
├── css/
│   ├── style.css         Design system, layout, หน้าแต่ละหน้า, responsive
│   ├── animation.css     Keyframes, floating hearts, petals, sparkles
│   └── games.css         UI ของเกมทั้ง 5
├── js/
│   ├── storage.js        LocalStorage: progress, rewards, grand prize, settings
│   ├── audio.js          Web Audio: เพลง + เสียงเอฟเฟกต์
│   ├── fx.js             Confetti, sparkles, toast, ฟังก์ชันวาด canvas
│   ├── reward.js         รายการรางวัล + Random Reward animation
│   ├── wheel.js          Lucky Wheel (Grand Prize)
│   ├── app.js            Router, Game Center, Game Shell, Final Surprise
│   └── games/
│       ├── memory.js
│       ├── pop-hearts.js
│       ├── cake.js
│       ├── catch-stars.js
│       └── quiz.js
├── assets/
│   ├── images/           (ว่าง — ภาพทั้งหมดเป็น SVG/CSS ในโค้ด)
│   ├── sounds/           (ว่าง — เสียงสร้างด้วย Web Audio)
│   └── fonts/            (ว่าง — ใช้ Google Fonts)
└── README.md
```

> ไม่ใช้ ES Modules เพื่อให้เปิดจากไฟล์ (`file://`) ได้โดยไม่ต้องมี Server — สคริปต์จึงต้องโหลดตามลำดับใน `index.html`

## Browser ที่รองรับ

Chrome / Edge / Firefox / Safari เวอร์ชันปัจจุบัน ทั้ง Desktop, Tablet และ Mobile
และรองรับ `prefers-reduced-motion` (ลด Animation อัตโนมัติสำหรับผู้ที่ตั้งค่าไว้)

---

*Made with Love, Just for You.* 💗
