export const coachColors = ['red', 'blue', 'gold'] as const;
export const coachNames = coachColors.map(color => 'coach-' + color);
export const cabins = [...coachColors, 'mint', 'pink'] as const;
export const paints = [0xed4551, 0x438fe9, 0xffbb32, 0x14acac, 0xff7790] as const;
