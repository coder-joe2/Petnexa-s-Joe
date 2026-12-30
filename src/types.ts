export type PetType =
  | 'Dog' | 'Cat' | 'Bird' | 'Rabbit' | 'Other'
  | 'Cow' | 'Bull / Ox' | 'Buffalo' | 'Goat' | 'Sheep' | 'Pig'
  | 'Chicken / Poultry' | 'Duck' | 'Quail' | 'Turkey'

/** Roles a person can choose when signing up. */
export type SignupRole = 'pet_owner' | 'farmer'
/** Stored account roles. Legacy 'user' accounts are treated as pet owners. */
export type UserRole = SignupRole | 'admin' | 'owner' | 'user'

export type FarmAnimalType =
  | 'cow' | 'bull_ox' | 'buffalo' | 'goat' | 'sheep' | 'chicken'
  | 'duck' | 'quail' | 'turkey' | 'pig' | 'rabbit'

export type FarmActivityKind = 'milk' | 'egg' | 'livestock'
export type PoultryVariant = 'Naattu Kozhi' | 'Broiler' | 'Layer'

export interface FarmActivityEntry {
  id: string
  date: string
  time?: string
  createdAt: string
  animalName?: string
  litres?: number
  morningLitres?: number
  eveningLitres?: number
  pricePerLitre?: number
  variant?: PoultryVariant
  eggCount?: number
  pricePerEgg?: number
  count?: number
  notes?: string
  revenue: number
  cost?: number
}

export interface FarmActivity {
  id: string
  name: string
  animalType: FarmAnimalType
  entries: FarmActivityEntry[]
  createdAt: string
  updatedAt?: string
}

export interface User {
  id: string
  name: string
  email: string
  phone: string
  city: string
  avatar?: string
  savedAlerts?: string[]
  /** Privilege/display role ('admin'/'owner' privileges are kept separate from the active workspace). */
  role?: UserRole
  /** Active workspace chosen at signup or in Profile > Account. */
  accountType?: SignupRole
  /** False only for brand-new accounts that still need the onboarding flow. */
  onboardingCompleted?: boolean
  mustChangePassword?: boolean
  createdAt: string
}

export interface AppNotification {
  id: string
  kind: 'welcome' | 'vaccine'
  title: string
  message: string
  createdAt: string
  /** Local date (YYYY-MM-DD) when this notification becomes due. Omit for immediate notifications. */
  remindOn?: string
  /** Local time (HH:MM) on remindOn. Omit for date-only/immediate notifications. */
  remindTime?: string
  readAt?: string
  browserNotifiedAt?: string
  vaccineId?: string
  petId?: string
  petName?: string
  vaccineName?: string
  emoji?: string
  dueDate?: string
  daysBefore?: number
}

export interface EmergencyInfo {
  altPhone: string
  address: string
  vetName: string
  vetPhone: string
  bloodGroup: string
  medical: string
}

export interface Pet {
  id: string
  name: string
  type: PetType
  breed: string
  gender: 'Male' | 'Female'
  birthDate: string
  /** Optional uploaded animal photo, stored as a small resized data URL. */
  photo?: string
  emergency?: EmergencyInfo
  publicId?: string
  isLost?: boolean
  /** Which workspace this profile belongs to. Older records are derived from type. */
  workspace?: SignupRole
}

export interface PublicPet {
  name: string
  type: PetType
  breed: string
  ownerName: string
  ownerPhone: string
  isLost: boolean
  emergency: EmergencyInfo
  updatedAt: number
}

export interface Vaccine {
  id: string
  petId: string
  name: string
  dueDate: string
  givenDate?: string
  /** Optional custom emoji shown on the calendar under the date. */
  emoji?: string
  /** Whether reminders are enabled for this entry. Older records omit it (treated as enabled). */
  reminder?: boolean
  /** Preferred local time (HH:MM) for the 2-day and 1-day reminders. */
  reminderTime?: string
}

/** One row of the vaccine schedule uploaded as CSV. An empty breed means all breeds. */
export interface VaccineRule {
  id: string
  petType: PetType
  breed: string
  vaccine: string
  ageWeeks: number
  repeatMonths: number
  notes: string
}

export interface PostComment {
  id: string
  author: string
  text: string
}

export interface Post {
  id: string
  author: string
  authorId?: string
  /** Public workspace role shown as a badge on community posts. */
  authorRole?: SignupRole
  text: string
  tag: string
  time: string
  likedBy: string[]
  comments: PostComment[]
}

export interface LitterAlert {
  id: string
  petType: PetType
  breed: string
  count: number
  city: string
  date: string
  author: string
}

export type ProductCategory = 'Food' | 'Toys' | 'Care' | 'Beds' | 'Wear'

export type PetEmotion = 'happy' | 'excited' | 'playful' | 'relaxed' | 'scared' | 'stressed'

export interface EmotionScore {
  emotion: PetEmotion
  /** 0 to 100, how strongly the visible cues support this emotion. */
  score: number
  evidence: string
}

export interface VideoAnalysis {
  petDetected: boolean
  petType: string
  primaryEmotion: PetEmotion | 'unknown'
  /** 0 to 100, how clear and consistent the visible signals are. */
  confidence: number
  summary: string
  /** Direct answer to the optional user question/instruction (empty when none was asked). */
  answer?: string
  emotions: EmotionScore[]
  behaviors: string[]
  activities: string[]
  advice: string
}

export interface Product {
  id: string
  name: string
  category: ProductCategory
  price: number
  icon: 'bone' | 'fish' | 'bed' | 'shirt' | 'pill' | 'cookie' | 'bath' | 'gift' | 'heart' | 'dog'
  tone: string
  blurb: string
  rating: number
  imageUrl?: string
  affiliateUrl?: string
}
