import type { LitterAlert, PetType, Post, Product } from './types'

export const PET_TYPES: PetType[] = ['Dog', 'Cat', 'Bird', 'Rabbit', 'Other']

export const FARM_PET_TYPES: PetType[] = [
  'Cow', 'Bull / Ox', 'Buffalo', 'Goat', 'Sheep', 'Pig',
  'Chicken / Poultry', 'Duck', 'Quail', 'Turkey', 'Rabbit',
]

export const VACCINE_SUGGESTIONS: Partial<Record<PetType, string[]>> = {
  Dog: ['Rabies', 'DHPP (Distemper, Parvo)', 'Leptospirosis', 'Bordetella'],
  Cat: ['Rabies', 'FVRCP (Feline triple)', 'FeLV'],
  Bird: ['Polyomavirus', "Pacheco's disease"],
  Rabbit: ['Myxomatosis', 'RHDV2'],
  Other: ['Annual health check'],
}

const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000).toISOString()

export const SEED_POSTS: Post[] = [
  {
    id: 'p1', author: 'Meera R.', authorRole: 'pet_owner', text: 'Bruno finished his DHPP booster today and was brave the whole time. Treats were involved.',
    tag: 'Health', time: hoursAgo(3), likedBy: ['a', 'b', 'c'], comments: [{ id: 'c1', author: 'Karthik', text: 'Great job Bruno!' }],
  },
  {
    id: 'p2', author: 'Arun K.', authorRole: 'pet_owner', text: 'Looking for a good groomer near Fairlands for a long-haired cat. Any recommendations?',
    tag: 'Question', time: hoursAgo(9), likedBy: ['a'], comments: [],
  },
  {
    id: 'p3', author: 'Divya S.', authorRole: 'farmer', text: 'Reminder: monsoon is the season for ticks. Check paws and ears after every walk.',
    tag: 'Tips', time: hoursAgo(26), likedBy: ['a', 'b', 'c', 'd', 'e'], comments: [],
  },
]

export const SEED_ALERTS: LitterAlert[] = [
  { id: 'a1', petType: 'Dog', breed: 'Indie', count: 5, city: 'Salem', date: hoursAgo(30), author: 'Suresh P.' },
  { id: 'a2', petType: 'Cat', breed: 'Persian', count: 3, city: 'Erode', date: hoursAgo(80), author: 'Anitha M.' },
  { id: 'a3', petType: 'Rabbit', breed: 'Holland Lop', count: 4, city: 'Coimbatore', date: hoursAgo(120), author: 'Vimal T.' },
]

export const PRODUCTS: Product[] = [
  { id: 'pr1', name: 'Chicken & Rice Kibble 3 kg', category: 'Food', price: 899, icon: 'bone', tone: 'bg-brand-100 text-brand-700', blurb: 'Complete adult dog food with no artificial colours.', rating: 4.6 },
  { id: 'pr2', name: 'Ocean Fish Cat Food 1.2 kg', category: 'Food', price: 649, icon: 'fish', tone: 'bg-sky-100 text-sky-700', blurb: 'High-protein recipe for indoor cats.', rating: 4.5 },
  { id: 'pr3', name: 'Calming Donut Bed', category: 'Beds', price: 1499, icon: 'bed', tone: 'bg-violet-100 text-violet-700', blurb: 'Soft, washable bed that helps anxious pets settle.', rating: 4.8 },
  { id: 'pr4', name: 'Rain Jacket with Reflective Strip', category: 'Wear', price: 799, icon: 'shirt', tone: 'bg-leaf-100 text-leaf-600', blurb: 'Waterproof and easy to put on for monsoon walks.', rating: 4.3 },
  { id: 'pr5', name: 'Tick & Flea Spot-on', category: 'Care', price: 549, icon: 'pill', tone: 'bg-rose-100 text-rose-700', blurb: 'One drop protects for a month. Vet recommended.', rating: 4.7 },
  { id: 'pr6', name: 'Training Treats Pack', category: 'Food', price: 299, icon: 'cookie', tone: 'bg-amber-100 text-amber-700', blurb: 'Small, low-calorie treats made for training.', rating: 4.4 },
  { id: 'pr7', name: 'Oatmeal Shampoo 500 ml', category: 'Care', price: 399, icon: 'bath', tone: 'bg-cyan-100 text-cyan-700', blurb: 'Gentle on sensitive skin and coat.', rating: 4.5 },
  { id: 'pr8', name: 'Rope & Rubber Toy Set', category: 'Toys', price: 449, icon: 'dog', tone: 'bg-orange-100 text-orange-700', blurb: 'Three durable toys for chewing and tug games.', rating: 4.6 },
  { id: 'pr9', name: 'Interactive Puzzle Feeder', category: 'Toys', price: 699, icon: 'gift', tone: 'bg-fuchsia-100 text-fuchsia-700', blurb: 'Slows down eating and keeps minds busy.', rating: 4.7 },
  { id: 'pr10', name: 'Leather Collar with Tag Slot', category: 'Wear', price: 599, icon: 'heart', tone: 'bg-pink-100 text-pink-700', blurb: 'Fits the Vetzora QR tag. Adjustable for all sizes.', rating: 4.8 },
]

export const EMOTIONS = [
  { key: 'happy', label: 'Happy', bar: 'bg-leaf-500', chip: 'bg-leaf-100 text-leaf-600' },
  { key: 'excited', label: 'Excited', bar: 'bg-brand-500', chip: 'bg-brand-100 text-brand-700' },
  { key: 'playful', label: 'Playful', bar: 'bg-violet-500', chip: 'bg-violet-100 text-violet-700' },
  { key: 'relaxed', label: 'Relaxed', bar: 'bg-sky-500', chip: 'bg-sky-100 text-sky-700' },
  { key: 'scared', label: 'Scared', bar: 'bg-amber-500', chip: 'bg-amber-100 text-amber-700' },
  { key: 'stressed', label: 'Stressed', bar: 'bg-rose-500', chip: 'bg-rose-100 text-rose-700' },
] as const
