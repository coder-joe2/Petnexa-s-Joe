export interface EmojiOption {
  emoji: string
  name: string
  keywords: string
}

/**
 * Curated emoji set for calendar entries. Each option has a readable name and
 * extra search keywords so searches like "travel", "vet" or "food" work well.
 */
export const EMOJI_OPTIONS: EmojiOption[] = [
  // Travel & outings
  { emoji: '✈️', name: 'Airplane', keywords: 'travel flight trip vacation fly airport' },
  { emoji: '🧳', name: 'Luggage', keywords: 'travel trip vacation suitcase packing' },
  { emoji: '🚗', name: 'Car', keywords: 'travel road trip drive outing' },
  { emoji: '🚂', name: 'Train', keywords: 'travel rail trip journey' },
  { emoji: '🚌', name: 'Bus', keywords: 'travel trip journey' },
  { emoji: '🚢', name: 'Ship', keywords: 'travel cruise boat trip' },
  { emoji: '🗺️', name: 'Map', keywords: 'travel trip route adventure' },
  { emoji: '🧭', name: 'Compass', keywords: 'travel direction adventure explore' },
  { emoji: '🏖️', name: 'Beach', keywords: 'travel vacation holiday holiday trip' },
  { emoji: '⛺', name: 'Camping', keywords: 'travel camping tent outdoors trip' },
  { emoji: '🏨', name: 'Hotel', keywords: 'travel stay trip booking' },
  { emoji: '🎒', name: 'Backpack', keywords: 'travel trip hike school' },
  { emoji: '🌍', name: 'Globe', keywords: 'travel world trip abroad' },
  { emoji: '🛂', name: 'Passport check', keywords: 'travel passport border airport' },
  { emoji: '🎫', name: 'Ticket', keywords: 'travel booking entry event' },

  // Health & vet
  { emoji: '💉', name: 'Syringe', keywords: 'vaccine vaccination shot injection vet health' },
  { emoji: '💊', name: 'Pill', keywords: 'medicine tablet deworming health vet' },
  { emoji: '🩺', name: 'Stethoscope', keywords: 'vet doctor checkup health clinic' },
  { emoji: '🏥', name: 'Hospital', keywords: 'vet clinic emergency health checkup' },
  { emoji: '🩹', name: 'Bandage', keywords: 'health injury wound care' },
  { emoji: '🧬', name: 'DNA', keywords: 'health test genetics breed' },
  { emoji: '🧪', name: 'Test tube', keywords: 'lab test blood health' },
  { emoji: '🌡️', name: 'Thermometer', keywords: 'health fever temperature' },
  { emoji: '❤️', name: 'Heart', keywords: 'love health care' },
  { emoji: '🦷', name: 'Tooth', keywords: 'dental teeth health' },
  { emoji: '👁️', name: 'Eye', keywords: 'eyesight checkup health' },

  // Pets & companions
  { emoji: '🐾', name: 'Paw prints', keywords: 'pet paw dog cat walk' },
  { emoji: '🐶', name: 'Dog', keywords: 'pet puppy pup' },
  { emoji: '🐱', name: 'Cat', keywords: 'pet kitten kitty' },
  { emoji: '🐰', name: 'Rabbit', keywords: 'pet bunny' },
  { emoji: '🐦', name: 'Bird', keywords: 'pet parrot' },
  { emoji: '🐹', name: 'Hamster', keywords: 'pet small animal' },
  { emoji: '🐢', name: 'Turtle', keywords: 'pet tortoise' },
  { emoji: '🐠', name: 'Fish', keywords: 'pet aquarium' },
  { emoji: '🦴', name: 'Bone', keywords: 'dog treat chew food' },

  // Food & feeding
  { emoji: '🍖', name: 'Meat', keywords: 'food meal dinner feed' },
  { emoji: '🍗', name: 'Chicken', keywords: 'food meal feed treat' },
  { emoji: '🐟', name: 'Fish food', keywords: 'food meal feed seafood' },
  { emoji: '🥣', name: 'Bowl', keywords: 'food meal feed breakfast' },
  { emoji: '🥫', name: 'Canned food', keywords: 'food tin meal feed' },
  { emoji: '🍎', name: 'Apple', keywords: 'food fruit snack healthy' },
  { emoji: '🥕', name: 'Carrot', keywords: 'food vegetable snack rabbit' },
  { emoji: '🧀', name: 'Cheese', keywords: 'food treat snack' },
  { emoji: '🍪', name: 'Cookie', keywords: 'food treat biscuit snack' },
  { emoji: '🍼', name: 'Milk bottle', keywords: 'food feeding puppy kitten newborn' },
  { emoji: '💧', name: 'Water drop', keywords: 'water drink hydration bath' },

  // Grooming & care
  { emoji: '✂️', name: 'Scissors', keywords: 'grooming haircut trim nail' },
  { emoji: '🛁', name: 'Bathtub', keywords: 'bath grooming wash clean' },
  { emoji: '🧼', name: 'Soap', keywords: 'bath grooming wash clean' },
  { emoji: '🧴', name: 'Lotion bottle', keywords: 'grooming shampoo care coat' },
  { emoji: '🪥', name: 'Toothbrush', keywords: 'grooming dental teeth clean' },
  { emoji: '🪮', name: 'Comb', keywords: 'grooming brush fur coat' },
  { emoji: '🧹', name: 'Broom', keywords: 'clean home grooming shed' },
  { emoji: '🫧', name: 'Bubbles', keywords: 'bath grooming wash clean' },

  // Play, exercise & fun
  { emoji: '🎾', name: 'Tennis ball', keywords: 'play fetch toy exercise' },
  { emoji: '🥏', name: 'Frisbee', keywords: 'play fetch toy park' },
  { emoji: '🧶', name: 'Yarn', keywords: 'play toy cat' },
  { emoji: '🪀', name: 'Yo-yo', keywords: 'play toy fun' },
  { emoji: '🏃', name: 'Running', keywords: 'walk run exercise park' },
  { emoji: '🚶', name: 'Walking', keywords: 'walk exercise leash park' },
  { emoji: '🎉', name: 'Party', keywords: 'celebration birthday event' },
  { emoji: '🎂', name: 'Birthday cake', keywords: 'birthday celebration anniversary' },
  { emoji: '📸', name: 'Camera', keywords: 'photo picture memory shoot' },
  { emoji: '🎵', name: 'Music', keywords: 'song fun calm' },

  // Everyday & reminders
  { emoji: '📌', name: 'Pin', keywords: 'reminder important note' },
  { emoji: '📅', name: 'Calendar', keywords: 'date schedule plan' },
  { emoji: '⏰', name: 'Alarm clock', keywords: 'reminder time wake schedule' },
  { emoji: '🏠', name: 'Home', keywords: 'house stay indoor' },
  { emoji: '🌳', name: 'Tree', keywords: 'park outdoors walk' },
  { emoji: '☀️', name: 'Sun', keywords: 'sunny weather morning' },
  { emoji: '🌙', name: 'Moon', keywords: 'night evening sleep' },
  { emoji: '💤', name: 'Sleeping', keywords: 'sleep rest nap bedtime' },
  { emoji: '🎁', name: 'Gift', keywords: 'present surprise toy' },
  { emoji: '🛒', name: 'Shopping cart', keywords: 'store shopping supplies' },
  { emoji: '⭐', name: 'Star', keywords: 'favorite special' },
  { emoji: '✅', name: 'Check mark', keywords: 'done complete task' },
  { emoji: '🏷️', name: 'Label', keywords: 'tag name note' },
  { emoji: '🧠', name: 'Brain', keywords: 'training train learn' },
]

export function searchEmojis(query: string) {
  const tokens = query.toLowerCase().trim().split(/\s+/).filter(Boolean)
  if (tokens.length === 0) return EMOJI_OPTIONS
  return EMOJI_OPTIONS.filter((option) => {
    const haystack = `${option.name} ${option.keywords} ${option.emoji}`.toLowerCase()
    return tokens.every((token) => haystack.includes(token))
  })
}

