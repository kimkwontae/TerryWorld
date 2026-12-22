// Each price is a whole number of won. These are pretend prices for counting.
export const products = {
  apple: ['사과', 100, 'food-apple'],
  banana: ['바나나', 100, 'food-banana'],
  strawberry: ['딸기', 300, 'food-strawberry'],
  orange: ['오렌지', 200, 'food-orange'],
  pineapple: ['파인애플', 500, 'food-pineapple'],
  lemon: ['레몬', 100, 'food-lemon'],
  tomato: ['토마토', 200, 'food-tomato'],
  carrot: ['당근', 100, 'food-carrot'],
  onion: ['양파', 100, 'mart-onion'],
  corn: ['옥수수', 200, 'food-corn'],
  milk: ['우유', 300, 'mart-milk'],
  egg: ['달걀', 200, 'mart-egg'],
  ham: ['햄', 300, 'mart-ham'],
  juice: ['주스', 200, 'mart-juice'],
  bread: ['식빵', 200, 'food-bread'],
  cake: ['케이크', 1000, 'mart-cake'],
  candle: ['초', 100, 'mart-candle'],
  cookies: ['과자', 200, 'mart-cookies'],
  soap: ['비누', 200, 'mart-soap'],
  shampoo: ['샴푸', 500, 'mart-shampoo'],
  towel: ['수건', 300, 'mart-towel'],
  detergent: ['세제', 500, 'mart-detergent'],
  tissue: ['휴지', 100, 'tool-tissue'],
  wipes: ['물티슈', 200, 'mart-wipes'],
  kibble: ['강아지 사료', 500, 'mart-kibble'],
  treat: ['강아지 간식', 200, 'mart-treat'],
  ball: ['공', 300, 'mart-ball'],
} as const;
export type Product = keyof typeof products;
export const aisles: { name: string; stock: Product[] }[] = [
  { name: '과일', stock: ['apple', 'banana', 'strawberry', 'orange', 'pineapple', 'lemon'] },
  { name: '채소', stock: ['tomato', 'carrot', 'onion', 'corn'] },
  { name: '냉장 식품', stock: ['milk', 'egg', 'ham', 'juice'] },
  { name: '빵과 간식', stock: ['bread', 'cake', 'candle', 'cookies'] },
  { name: '생활용품', stock: ['soap', 'shampoo', 'towel', 'detergent', 'tissue', 'wipes'] },
  { name: '반려동물 용품', stock: ['kibble', 'treat', 'ball'] },
];
export function section(item: Product): number {
  return aisles.findIndex(a => a.stock.includes(item));
}
export interface Mission {
  title: string;
  level: 1 | 2 | 3 | 4;
  list: Product[];
}
export const missions: Mission[] = [
  { title: '첫 심부름', level: 1, list: ['apple', 'banana'] },
  { title: '아침 식사 준비', level: 2, list: ['milk', 'egg', 'bread'] },
  { title: '맛있는 저녁', level: 2, list: ['tomato', 'carrot', 'onion'] },
  { title: '과일 파티', level: 3, list: ['apple', 'apple', 'banana', 'strawberry'] },
  { title: '소풍 가는 날', level: 3, list: ['bread', 'ham', 'juice'] },
  { title: '목욕할 시간', level: 3, list: ['soap', 'shampoo', 'towel'] },
  { title: '강아지 돌보기', level: 3, list: ['kibble', 'treat', 'ball'] },
  { title: '생일 파티', level: 4, list: ['cake', 'candle', 'candle', 'cookies', 'juice'] },
  { title: '깨끗한 우리 집', level: 4, list: ['detergent', 'tissue', 'tissue', 'wipes'] },
  { title: '토마토 수프', level: 4, list: ['tomato', 'corn', 'carrot', 'bread'] },
  { title: '오렌지 주스', level: 4, list: ['orange', 'orange', 'pineapple', 'lemon'] },
];

export const capacity = 6;
const cash = [100, 500, 1000, 5000];
export function makeChange(amount: number): number[] {
  const result: number[] = [];
  for (let i = cash.length - 1; i >= 0; i--) {
    while (amount >= cash[i]) {
      result.push(cash[i]);
      amount -= cash[i];
    }
  }
  return result;
}

export class Shopping {
  readonly mission?: Mission;
  readonly cart: Product[] = [];
  readonly scanned = new Set<number>();
  readonly change: number[] = [];
  total = 0;
  paid = 0;
  constructor(mission?: Mission) {
    this.mission = mission;
  }

  get denominations(): readonly number[] {
    switch (this.mission?.level) {
      case 1: return [100, 500];
      case 2: return [100];
      case 3: return [100, 500, 1000];
      default: return cash;
    }
  }

  needed(item: Product): number {
    const target = this.mission?.list.filter(id => id === item).length ?? capacity;
    return target - this.cart.filter(id => id === item).length;
  }

  get ready(): boolean {
    return this.cart.length > 0 && (!this.mission || this.mission.list.length === this.cart.length);
  }

  add(item: Product): boolean {
    if (this.scanned.size || this.cart.length >= capacity || this.needed(item) <= 0) return false;
    this.cart.push(item);
    return true;
  }

  remove(index: number): void {
    if (!this.scanned.size && index >= 0) this.cart.splice(index, 1);
  }

  scan(index: number): boolean {
    if (!this.ready || !this.cart[index] || this.scanned.has(index)) return false;
    this.scanned.add(index);
    this.total += products[this.cart[index]][1];
    return true;
  }

  pay(amount: number): boolean {
    if (this.paid >= this.total || this.scanned.size !== this.cart.length ||
        !this.denominations.includes(amount)) return false;
    this.paid += amount;
    if (this.paid > this.total) this.change.push(...makeChange(this.paid - this.total));
    return true;
  }
}
