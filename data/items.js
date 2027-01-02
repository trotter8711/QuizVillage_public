// ───────────────────────────────────────────────
//  이름 · 용돈 · 아이템 설정  (메모장으로 고칠 수 있어요)
// ───────────────────────────────────────────────

const CONFIG = {
  name: "하늘",        // 이름
  nick: "하늘이",      // "하늘이의 집"처럼 쓰이는 이름
  call: "하늘아",      // 부를 때

  // 문제 하나를 맞히면 받는 용돈 [새싹, 저학년, 고학년]  (10문제에 300원쯤)
  reward: [25, 28, 30],
  // 문제 난이도는 레벨이 오르면 저절로 올라가요. [섞여 나오기 시작하는 레벨, 전부 그 문제로 바뀌는 레벨]
  midLevels: [3, 5],   // 초등 저학년 문제
  highLevels: [7, 9],  // 초등 고학년 문제
  comboBonus: 2,       // 연속 정답 1개마다 추가 용돈 (최대 5개까지 쌓임)
  dailyGift: 300,      // 집에 있는 돼지저금통에서 하루 한 번 받는 용돈
  roundSize: 3,        // 한 번 말 걸 때 나오는 문제 수
  restSeconds: 60,     // 퀴즈를 낸 주민이 쉬는 시간(초)
};

// 새 아이템 추가 방법: 아래 줄을 복사해서 이름, 가격, 그림(이모지)만 바꾸면 됩니다.
//   id    : 겹치지 않는 영어 이름 (한 번 정하면 바꾸지 마세요)
//   icon  : 이모지 (윈도우에서 '윈도우키 + .' 을 누르면 고를 수 있어요)
const ITEMS = {
  // 장난감 가게 : 집에 놓고 꾸밀 수 있어요
  toy: [
    { id: "yoyo",     name: "요요",          price: 300,  icon: "🪀", desc: "빙글빙글 오르락내리락!" },
    { id: "cake",     name: "딸기 케이크",   price: 300,  icon: "🍰", desc: "보기만 해도 달콤해." },
    { id: "ball",     name: "축구공",        price: 400,  icon: "⚽", desc: "뻥! 슛~ 골인!" },
    { id: "plant",    name: "초록 화분",     price: 400,  icon: "🪴", desc: "물을 주면 쑥쑥 자라요." },
    { id: "bear",     name: "곰인형",        price: 500,  icon: "🧸", desc: "꼭 안으면 폭신폭신해." },
    { id: "car",      name: "빨간 자동차",   price: 600,  icon: "🚗", desc: "부릉부릉! 출발!" },
    { id: "trex",     name: "티라노 인형",   price: 800,  icon: "🦖", desc: "크아앙! 사실은 순해요." },
    { id: "firetruck",name: "소방차",        price: 900,  icon: "🚒", desc: "삐뽀삐뽀! 불 끄러 가자!" },
    { id: "train",    name: "칙칙폭폭 기차", price: 1000, icon: "🚂", desc: "칙칙폭폭 칙칙폭폭!" },
    { id: "robot",    name: "변신 로봇",     price: 1200, icon: "🤖", desc: "삐빅. 만나서 반가워." },
    { id: "plane",    name: "비행기",        price: 1300, icon: "✈️", desc: "하늘 높이 슈우웅~" },
    { id: "rocket",   name: "우주 로켓",     price: 1500, icon: "🚀", desc: "3, 2, 1, 발사!" },
    { id: "guitar",   name: "기타",          price: 1800, icon: "🎸", desc: "징가징가~ 오늘은 나도 가수." },
    { id: "scope",    name: "천체 망원경",   price: 2000, icon: "🔭", desc: "달 토끼가 보일까?" },
    { id: "game",     name: "게임기",        price: 2500, icon: "🎮", desc: "하루에 조금씩만 하기!" },
    { id: "piano",    name: "피아노",        price: 3000, icon: "🎹", desc: "도레미파솔라시도~" },
    { id: "ufo",      name: "UFO 모형",      price: 3500, icon: "🛸", desc: "외계인 친구가 두고 갔대." },
    { id: "trophy",   name: "황금 트로피",   price: 5000, icon: "🏆", desc: "퀴즈 챔피언의 증거!" },
  ],

  // 펫 가게 : 하늘이를 졸졸 따라다녀요
  pet: [
    { id: "chick",   name: "삐약 병아리",  price: 1000, icon: "🐥", desc: "삐약삐약! 엄마인 줄 알아요." },
    { id: "turtle",  name: "느긋 거북이",  price: 1200, icon: "🐢", desc: "천천히, 하지만 끝까지!" },
    { id: "rabbit",  name: "깡총 토끼",    price: 1500, icon: "🐇", desc: "당근을 제일 좋아해." },
    { id: "dog",     name: "멍멍 강아지",  price: 2000, icon: "🐕", desc: "세상에서 네가 제일 좋대." },
    { id: "cat",     name: "야옹 고양이",  price: 2000, icon: "🐈", desc: "도도하지만 애교쟁이." },
    { id: "penguin", name: "뒤뚱 펭귄",    price: 2500, icon: "🐧", desc: "남극에서 놀러 왔어요." },
    { id: "dino",    name: "아기 공룡",    price: 5000, icon: "🦕", desc: "알에서 막 깨어났어!" },
    { id: "unicorn", name: "유니콘",       price: 6000, icon: "🦄", desc: "무지개를 건너온 친구." },
    { id: "dragon",  name: "꼬마 용",      price: 8000, icon: "🐉", desc: "아직 불은 못 뿜어요." },
  ],

  // 모자 가게 : 머리에 쓸 수 있어요
  // sprite: cap(야구모자) straw(밀짚) bunny(토끼귀) dino(공룡) wizard(마법사) crown(왕관)
  // color : 야구모자, 마법사 모자의 색
  hat: [
    { id: "cap",    name: "빨간 야구모자", price: 500,   sprite: "cap", color: "#e0483e", desc: "운동하러 갈 때 딱!" },
    { id: "capblue",name: "파란 야구모자", price: 500,   sprite: "cap", color: "#3f7fe0", desc: "시원한 바다색 모자." },
    { id: "straw",  name: "밀짚모자",      price: 600,   sprite: "straw",  desc: "햇볕 쨍쨍한 날에 써요." },
    { id: "bunny",  name: "토끼 귀",       price: 800,   sprite: "bunny",  desc: "쫑긋! 소리가 잘 들려." },
    { id: "dinohat",name: "공룡 모자",     price: 1200,  sprite: "dino",   desc: "나는야 꼬마 공룡!" },
    { id: "wizard", name: "마법사 모자",   price: 1500,  sprite: "wizard", color: "#6a4fc4", desc: "수리수리 마수리~" },
    { id: "shoes",  name: "번개 운동화",   price: 2000,  shoes: true, icon: "👟", desc: "신으면 훨씬 빨리 달려요!" },
    { id: "crown",  name: "황금 왕관",     price: 10000, sprite: "crown",  desc: "퀴즈 마을 최고의 보물!" },
  ],
};

// 다이애건 앨리 (호그와트 성 안) : 마법 지팡이와 빗자루. 마을 가게보다 두 배 넘게 비싸요
//   speed : 빗자루를 타고 날 때 빠르기 (덤블도어 교수님께 받은 빗자루는 1.5)
//   color : 빗자루 손잡이 색
const MAGIC = [
  { id: "wand",       shop: "wand",  name: "마법 지팡이", price: 4000,  icon: "🪄", desc: "지팡이가 주인을 고른대요. 마법 교실에서 주문을 배우려면 꼭 있어야 해요!" },
  { id: "nimbus2000", shop: "broom", name: "님부스 2000", price: 6000,  icon: "🧹", speed: 1.8, color: "#7a4422", desc: "반짝반짝 윤이 나는 인기 빗자루. 덤블도어 빗자루보다 빨라요!" },
  { id: "nimbus2001", shop: "broom", name: "님부스 2001", price: 9000,  icon: "🧹", speed: 2.1, color: "#2a1a14", desc: "님부스 2000보다 더 빠른 새 모델!" },
  { id: "firebolt",   shop: "broom", name: "파이어볼트", price: 15000, icon: "🧹", speed: 2.5, color: "#4a2418", gold: true, desc: "세상에서 제일 빠른 빗자루. 바람처럼 날아요!" },
];
// 마법 교실에서 배우는 주문
const SPELL = { id: "levi", name: "윙가르디움 레비오우사", price: 10000, icon: "🪶" };
