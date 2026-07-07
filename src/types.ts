export type OrderStatus = 'pending' | 'preparing' | 'delivering' | 'completed';

export interface Order {
  id: string;
  category: '열매1반' | '열매2반' | '선생님';
  name: string;
  drink: '블루베리 스무디' | '토마토 주스';
  status: OrderStatus;
  timestamp: number;
  cupType?: 'pretty' | 'normal';
  strawType?: 'thick' | 'thin' | 'none';
}

export const CATEGORIES = {
  YEOLMAE_1: '열매1반',
  YEOLMAE_2: '열매2반',
  TEACHER: '선생님',
} as const;

export type CategoryType = typeof CATEGORIES[keyof typeof CATEGORIES];

export const CLASS_MEMBERS: Record<CategoryType, string[]> = {
  '열매1반': ['김별하', '김유현', '김이안', '김정음', '김희담', '박규나', '박규리', '성태양', '최이래'],
  '열매2반': ['김강우', '김다은', '서유리', '이재희', '이지온', '임리율', '지승준', '최준혁', '표찬희'],
  '선생님': [
    '이미숙', '이동희', '이다래', '임현수', '최민정', '김라은', '조경연', '김혜림', '배지은', '김수연', 
    '장효진', '전주연', '이종옥', '심민정', '박선희', '이미리', '이경숙', '차지영', '장문영', 
    '남선우', '박민정', '전정미', '정인옥', '김채원', '김태은', '인혜연', '최하은'
  ],
};

export interface DrinkInfo {
  id: 'blueberry' | 'tomato';
  name: '블루베리 스무디' | '토마토 주스';
  emoji: string;
  image: string;
  benefits: string;
  ingredients: string[];
  steps: string[];
  color: string;
  bgGrad: string;
}

export const DRINK_LIST: DrinkInfo[] = [
  {
    id: 'blueberry',
    name: '블루베리 스무디',
    emoji: '🫐',
    image: 'blueberry_smoothie', // Will match the generated image path dynamically or static import
    benefits: '눈이 반짝반짝 튼튼해지고 몸이 쌩쌩해져요! 🌟',
    ingredients: ['냉동 블루베리 1/2컵', '마시는 요거트 1통', '알룰로스 1스푼', '각얼음 2알', '지퍼백'],
    steps: [
      '지퍼백에 블루베리와 알룰로스를 넣고 손으로 꾹꾹 으깨어 보아요!',
      '잘 으깨어 보라색 과즙이 가득해진 주머니를 관찰해요! 👀',
      '믹서기에 블루베리와 요거트, 얼음을 넣어 쌩쌩 갈아주세요! 🌪️',
      '컵에 예쁘게 붓고 생블루베리 토핑을 얹은 뒤 굵은 빨대로 냠냠!'
    ],
    color: 'purple',
    bgGrad: 'from-purple-100 to-indigo-100 border-purple-300'
  },
  {
    id: 'tomato',
    name: '토마토 주스',
    emoji: '🍅',
    image: 'tomato_juice',
    benefits: '몸의 피로가 싹 가시고 피부와 뼈가 튼튼해져요! 💪',
    ingredients: ['방울토마토 8~10알', '알룰로스 1스푼', '소금 약간', '물 1/3컵', '얼음 1알', '지퍼백', '믹서기'],
    steps: [
      '수확한 토마토의 꼭지를 따고 깨끗한 물에 싹싹 씻어요! 💦',
      '지퍼백에 넣은 뒤 주먹이나 손바닥으로 꾹 눌러 톡! 터뜨려요! 💥',
      '토마토즙, 알룰로스, 정수물과 얼음을 믹서기에 부어 갈아주세요! 🌪️',
      '껍질이 곱게 갈린 새빨간 토마토 주스를 컵에 예쁘게 담아 완성!'
    ],
    color: 'red',
    bgGrad: 'from-red-100 to-orange-100 border-red-300'
  }
];
