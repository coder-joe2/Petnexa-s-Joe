import type { PetType } from '../types'
import { speciesMeta } from '../lib/petSpecies'

interface Props {
  type: PetType
  /** Optional uploaded animal photo (resized data URL). */
  image?: string
  size?: 'sm' | 'md' | 'lg'
  alt?: string
}

export default function PetAvatar({ type, image, size = 'md', alt }: Props) {
  const { emoji, tone } = speciesMeta(type)
  const box = size === 'sm' ? 'h-9 w-9 rounded-xl' : size === 'lg' ? 'h-16 w-16 rounded-2xl' : 'h-12 w-12 rounded-2xl'
  const emojiSize = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-3xl' : 'text-2xl'

  if (image) {
    return (
      <span className={`block shrink-0 overflow-hidden bg-ink-50 ring-1 ring-ink-100 ${box}`}>
        <img
          src={image}
          alt={alt ?? ''}
          className="h-full w-full object-cover"
          draggable={false}
          loading="lazy"
        />
      </span>
    )
  }

  return (
    <span
      className={`grid shrink-0 place-items-center leading-none ${box} ${tone}`}
      role={alt ? 'img' : undefined}
      aria-label={alt}
      aria-hidden={alt ? undefined : true}
    >
      <span aria-hidden className={emojiSize}>{emoji}</span>
    </span>
  )
}
