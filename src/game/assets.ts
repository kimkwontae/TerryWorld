export interface ImageAsset {
  key: string;
  path: string;
}

export const IMAGE_ASSETS: ImageAsset[] = [
  // Fluent Emoji 3D (MIT)
  { key: 'animal-cow', path: 'assets/fluent/animal-cow.png' },
  { key: 'animal-pig', path: 'assets/fluent/animal-pig.png' },
  { key: 'animal-sheep', path: 'assets/fluent/animal-sheep.png' },
  { key: 'animal-chicken', path: 'assets/fluent/animal-chicken.png' },
  { key: 'animal-rabbit', path: 'assets/fluent/animal-rabbit.png' },
  { key: 'animal-duck', path: 'assets/fluent/animal-duck.png' },
  { key: 'animal-goat', path: 'assets/fluent/animal-goat.png' },
  { key: 'animal-horse', path: 'assets/fluent/animal-horse.png' },
  { key: 'food-grass', path: 'assets/fluent/food-grass.png' },
  { key: 'food-carrot', path: 'assets/fluent/food-carrot.png' },
  { key: 'food-apple', path: 'assets/fluent/food-apple.png' },
  { key: 'food-corn', path: 'assets/fluent/food-corn.png' },
  { key: 'food-fish', path: 'assets/fluent/food-fish.png' },
  { key: 'food-hay', path: 'assets/fluent/food-hay.png' },
  { key: 'food-banana', path: 'assets/fluent/food-banana.png' },
  { key: 'food-bread', path: 'assets/fluent/food-bread.png' },
  { key: 'fish-blue', path: 'assets/fluent/fish-blue.png' },
  { key: 'fish-tropical', path: 'assets/fluent/fish-tropical.png' },
  { key: 'fish-blowfish', path: 'assets/fluent/fish-blowfish.png' },
  { key: 'fish-shark', path: 'assets/fluent/fish-shark.png' },
  { key: 'fish-dolphin', path: 'assets/fluent/fish-dolphin.png' },
  { key: 'food-shrimp', path: 'assets/fluent/food-shrimp.png' },
  { key: 'train-locomotive', path: 'assets/fluent/train-locomotive.png' },
  { key: 'automobile', path: 'assets/fluent/automobile.png' },
  { key: 'bg-cloud', path: 'assets/fluent/bg-cloud.png' },
  { key: 'bg-sun', path: 'assets/fluent/bg-sun.png' },
  { key: 'bg-tree', path: 'assets/fluent/bg-tree.png' },
  { key: 'bg-pine', path: 'assets/fluent/bg-pine.png' },
  { key: 'bg-house', path: 'assets/fluent/bg-house.png' },
  { key: 'bg-cactus', path: 'assets/fluent/bg-cactus.png' },
  { key: 'bg-snowman', path: 'assets/fluent/bg-snowman.png' },
  { key: 'bg-ferris', path: 'assets/fluent/bg-ferris.png' },
  { key: 'bg-circus', path: 'assets/fluent/bg-circus.png' },
  { key: 'bg-mushroom', path: 'assets/fluent/bg-mushroom.png' },
  { key: 'bg-balloon', path: 'assets/fluent/bg-balloon.png' },

  // Kenney CC0
  { key: 'car-black', path: 'assets/kenney/bumper-cars/car-black.png' },
  { key: 'car-blue', path: 'assets/kenney/bumper-cars/car-blue.png' },
  { key: 'car-green', path: 'assets/kenney/bumper-cars/car-green.png' },
  { key: 'car-red', path: 'assets/kenney/bumper-cars/car-red.png' },
  { key: 'car-yellow', path: 'assets/kenney/bumper-cars/car-yellow.png' },
  { key: 'decor-rock-a', path: 'assets/kenney/aquarium/background_rock_a.png' },
  { key: 'decor-rock-b', path: 'assets/kenney/aquarium/background_rock_b.png' },
  { key: 'decor-seaweed-a', path: 'assets/kenney/aquarium/background_seaweed_a.png' },
  { key: 'decor-seaweed-c', path: 'assets/kenney/aquarium/background_seaweed_c.png' },
  { key: 'decor-seaweed-e', path: 'assets/kenney/aquarium/background_seaweed_e.png' },
];


export const TOON_ATLASES = [
  'person-male',
  'person-female',
  'person-male-adventurer',
  'person-female-adventurer',
] as const;

export const ANIMAL_SPRITE_KEYS = [
  'animal-cow',
  'animal-pig',
  'animal-sheep',
  'animal-chicken',
  'animal-rabbit',
  'animal-duck',
  'animal-goat',
  'animal-horse',
] as const;

export const FISH_SPRITE_KEYS = [
  'fish-blue',
  'fish-tropical',
  'fish-blowfish',
  'fish-shark',
  'fish-dolphin',
] as const;
