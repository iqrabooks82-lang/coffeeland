// Coffeeland belgisi: jigarrang doira ichida krem tilda (asl logodan vektorga o'tkazilgan)
export const TILDA = 'M163.4 340.7L201.0 308.2C226.3 286.4 284.2 286.5 319.8 319.6C355.4 352.7 413.2 352.8 438.6 331.0L476.2 298.5'
export const TILDA_UZ = 358 // chiziq uzunligi — "o'zi chiziladi" animatsiyasi uchun

export default function Logo({ className = '', title }) {
  return (
    <svg className={'logo ' + className} viewBox="0 0 640 640" role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <circle className="logo-c" cx="320" cy="320" r="320" />
      <path className="logo-t" d={TILDA} />
    </svg>
  )
}
