/* =========================================================
   config.js — ✏️ ไฟล์เดียวที่ต้องแก้เพื่อปรับเนื้อหาเว็บ
   ========================================================= */
window.HBD = window.HBD || {};

window.HBD.CONFIG = {
  name: 'Ploy',
  fullName: 'Ploy Varee Lantamthong',
  age: 22,
  dateText: '28 November 2026',

  /* ---------- STEP 1 : คำอวยพร ---------- */
  greeting: {
    title: 'Happy Birthday',
    to: 'ถึง พลอย คนเก่งและน่ารักที่สุด,',
    paragraphs: [
      'สุขสันต์วันเกิดครบรอบ 22 ปีนะ วันนี้เป็นอีกหนึ่งวันที่พิเศษที่สุดของปี เพราะเป็นวันที่คนที่สดใส อบอุ่น และใจดีแบบพลอยได้เกิดมาบนโลกใบนี้',
      'ขอบคุณที่เป็นตัวเองในแบบที่ดีที่สุดเสมอ ขอให้ปีนี้ได้เจอแต่สิ่งดี ๆ ได้ทำในสิ่งที่รัก ได้หัวเราะเยอะ ๆ และได้รับความรักกลับมามากมาย เหมือนที่พลอยมอบให้คนรอบตัวมาตลอด'
    ],
    sign: 'จากคนที่ตั้งใจทำเว็บนี้ให้'
  },

  /* ---------- STEP 2 : ความทรงจำ (รูป + วิดีโอ) ----------
     ใส่ไฟล์ไว้ในโฟลเดอร์ assets/ (ตอนนี้ใช้ assets/images/img/) แล้วแก้รายการด้านล่าง
     date ใส่หรือไม่ใส่ก็ได้ (เช่น date: '2026')
     type: 'image'   → { src }
     type: 'video'   → { src, poster? }           (.mp4 แนะนำ)
     type: 'youtube' → { id }                     (เช่น 'dQw4w9WgXcQ')
     ถ้ายังไม่มีไฟล์ หน้าเว็บจะแสดงกรอบว่างพร้อมชื่อไฟล์ที่ต้องใส่
  -------------------------------------------------------- */
  memories: [
    /* ลุคผมยาว กิ๊บจิ้งจก */
    { type: 'image', src: 'assets/images/img/50983_0.jpg', caption: 'ลุคกิ๊บจิ้งจก น่ารักแบบไม่ต้องพยายาม' },
    { type: 'image', src: 'assets/images/img/50981_0.jpg', caption: 'ยิ้มมุมปากแบบนี้ ใครจะไหว' },
    { type: 'image', src: 'assets/images/img/50982_0.jpg', caption: 'ส่งจุ๊บผ่านจอ ม๊วฟ ๆ' },
    { type: 'image', src: 'assets/images/img/50984_0.jpg', caption: 'ขนน้องยาวแล้ว' },
    /* ลุคเสื้อฟ้า แว่นใส */
    { type: 'image', src: 'assets/images/img/50989_0.jpg', caption: 'ยิ้มหวานต้อนรับทุกคนเข้าไลฟ์' },
    { type: 'image', src: 'assets/images/img/50992_0.jpg', caption: 'ท่าดอกไม้บาน เบอร์หนึ่ง' },
    { type: 'image', src: 'assets/images/img/50993_0.jpg', caption: 'มินิฮาร์ทจากใจ' },
    { type: 'image', src: 'assets/images/img/50990_0.jpg', caption: 'ขยิบตาแลบลิ้น ขี้เล่นที่สุด' },
    { type: 'image', src: 'assets/images/img/50991_0.jpg', caption: 'หัวใจบนหัว พร้อมแลบลิ้นแบบจัดเต็ม' },
    { type: 'image', src: 'assets/images/img/50994_0.jpg', caption: 'ปากจู๋ จิ้มแก้มสองข้าง' },
    { type: 'image', src: 'assets/images/img/50988_0.jpg', caption: 'จัดผมหน้าม้ากันกลางไลฟ์' },
    { type: 'image', src: 'assets/images/img/50987_0.jpg', caption: 'กิ๊บดาวคู่ กับแก้มป่อง ๆ' },
    { type: 'image', src: 'assets/images/img/50985_0.jpg', caption: 'เข้าใกล้กล้องจนเห็นแต่ตาโต ๆ' },
    { type: 'image', src: 'assets/images/img/50986_0.jpg', caption: 'ยิ้มกว้างที่สุดในโลก' },
    { type: 'image', src: 'assets/images/img/50995_0.jpg', caption: 'เท้าคางมองกล้อง ละลายเลย' },
    /* ลุคแว่น โหมดตั้งใจ */
    { type: 'image', src: 'assets/images/img/50978_0.jpg', caption: 'เป็นมะเร็งที่แขนครั้งแรก' },
    /* ลุคเสื้อเชิ้ตขาว */
    { type: 'image', src: 'assets/images/img/50980_0.jpg', caption: 'เสื้อเชิ้ตขาวกับหน้างอน ๆ' },
    { type: 'image', src: 'assets/images/img/50979_0.jpg', caption: 'มัดผมยังไม่เสร็จก็สวยแล้ว' },
    /* ลุคเสื้อชมพู กิ๊บโบว์ขาว */
    { type: 'image', src: 'assets/images/img/50996_0.jpg', caption: 'จิ้มแก้ม ขยิบตา ปากจู๋ ครบสูตร' },
    { type: 'image', src: 'assets/images/img/50997_0.jpg', caption: 'ขยิบตาข้างเดียว ใจละลายทั้งไลฟ์' },
    { type: 'image', src: 'assets/images/img/50998_0.jpg', caption: 'กิ๊บโบว์สีขาว ลุคคุณหนู' },
    { type: 'image', src: 'assets/images/img/50999_0.jpg', caption: 'ท่าดอกไม้ เวอร์ชันผมยาว' },
    { type: 'image', src: 'assets/images/img/51001_0.jpg', caption: 'เสยผมเบา ๆ แต่ใจคนดูเต้นแรง' },
    { type: 'image', src: 'assets/images/img/51002_0.jpg', caption: 'แลบลิ้นขยิบตา ตัวแสบประจำไลฟ์' },
    { type: 'image', src: 'assets/images/img/51000_0.jpg', caption: 'หัวใจดวงโต ส่งให้ทุกคนที่ดูอยู่' },
    /* ปิดท้าย */
    { type: 'image', src: 'assets/images/img/51003_0.jpg', caption: 'หัวเราะไปกับคอมเมนต์ อยากเห็นยิ้มแบบนี้ทุกวัน' }
  ],

  /* ---------- STEP 4 : สุ่มของขวัญ ----------
     หมุนวงล้อ 2 ครั้ง ผลถูกล็อกไว้ตาม fixedResults (ตามลำดับครั้งที่หมุน)
  -------------------------------------------------------- */
  prizes: [
    { id: 'piano',     label: 'เปียโนไฟฟ้า',        name: 'เปียโนไฟฟ้า',               icon: 'p-piano',     desc: 'เปียโนไฟฟ้าสำหรับบรรเลงเพลงโปรดได้ทุกวัน' },
    { id: 'dryer',     label: 'เซ็ตเป่าผม Simplus',  name: 'เซ็ตไดร์เป่าผม Simplus',     icon: 'p-dryer',     desc: 'เซ็ตเป่าผม Simplus ให้ผมสวยทุกวัน' },
    { id: 'watch',     label: 'นาฬิกา',             name: 'นาฬิกา',                    icon: 'p-watch',     desc: 'นาฬิกาเรือนสวย ให้ทุกนาทีมีความหมาย' },
    { id: 'eveandboy', label: 'Eveandboy',          name: 'ช้อป Eveandboy',            icon: 'p-cosmetic',  desc: 'ช้อปเครื่องสำอางที่ Eveandboy ตามใจชอบ' },
    { id: 'robot',     label: 'หุ่นยนต์ดูดถูพื้น',     name: 'หุ่นยนต์ดูดฝุ่น-ถูพื้น',       icon: 'p-robot',     desc: 'ผู้ช่วยทำความสะอาดบ้านอัตโนมัติ' },
    { id: 'quartz',    label: 'หินควอตซ์',           name: 'หินควอตซ์พลังงาน',          icon: 'p-crystal',   desc: 'หินควอตซ์เสริมพลังบวก' },
    { id: 'projector', label: 'โปรเจกเตอร์',         name: 'โปรเจกเตอร์',                icon: 'p-projector', desc: 'โรงหนังส่วนตัวที่ห้อง' },
    { id: 'fan',       label: 'พัดลมฟอกอากาศ',      name: 'พัดลมฟอกอากาศ',             icon: 'p-fan',       desc: 'ลมเย็นพร้อมอากาศบริสุทธิ์' },
    { id: 'stock',     label: 'หุ้น',               name: 'หุ้น',                       icon: 'p-stock',     desc: 'หุ้นสำหรับลงทุนเพื่ออนาคต' },
    { id: 'massager',  label: 'เครื่องนวดหน้า',       name: 'เครื่องนวดหน้า',              icon: 'p-massager',  desc: 'ผ่อนคลายผิวหน้าหลังวันเหนื่อย ๆ' }
  ],
  /* ลำดับช่องบนวงล้อ (ตามเข็มนาฬิกา) — จัดไม่ให้รางวัลที่ล็อกอยู่ติดกัน */
  wheelOrder: ['piano', 'robot', 'watch', 'quartz', 'stock', 'dryer', 'projector', 'eveandboy', 'fan', 'massager'],
  fixedResults: ['piano', 'dryer'],

  /* ---------- หน้าสุดท้าย ---------- */
  finalWishes: [
    'ขอให้ปีที่ 22 เป็นปีที่เต็มไปด้วยความสุข',
    'ขอให้ทุกวันมีแต่รอยยิ้ม',
    'ขอให้สิ่งที่ตั้งใจไว้สำเร็จทุกอย่าง',
    'และขอให้มีแต่เรื่องดี ๆ เข้ามาในชีวิต'
  ]
};
