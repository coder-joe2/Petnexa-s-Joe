import { QRCodeSVG } from 'qrcode.react'

interface Props { name?: string; sub?: string; value?: string }

/** Decorative swinging collar tag with a scanning line. Used on the home and login screens. */
export default function CollarTag({ name = 'Bruno', sub = 'Labrador · call Priya', value = 'PETNEXA DEMO TAG' }: Props) {
  return (
    <div className="origin-top animate-sway">
      <div className="mx-auto h-10 w-3 rounded-b bg-brand-500" />
      <div className="relative w-56 rounded-[28px] bg-white p-5 shadow-2xl shadow-black/40">
        <div className="mx-auto -mt-1 mb-3 h-3 w-3 rounded-full bg-ink-100" />
        <div className="relative rounded-2xl bg-ink-50 p-3">
          <div className="flex justify-center">
            <QRCodeSVG value={value} size={160} level="M" fgColor="#0e2a30" bgColor="transparent" />
          </div>
          <span className="absolute inset-x-3 h-0.5 animate-scan rounded bg-brand-500 shadow-[0_0_12px_2px_rgba(249,115,22,.7)]" />
        </div>
        <p className="mt-4 text-center font-display text-lg font-bold text-ink-900">{name}</p>
        <p className="text-center text-xs text-ink-500">{sub}</p>
      </div>
    </div>
  )
}
