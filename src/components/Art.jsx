// Mahsulot rasmi bo'lmaganda chiqadigan chizma. Haqiqiy foto Sheets → Menyu → rasm_url dan keladi.
let gid = 0
const RANG = [
  [/espresso|amerikano|qora qahva/i, '#3e2215', '#6d3d22'],
  [/mokko|shokolad|brauni/i, '#5b3220', '#9a6440'],
  [/matcha|ko.k choy/i, '#7fa650', '#d9e6b9'],
  [/qora choy|choy/i, '#9b4a20', '#d38a52'],
  [/karamel/i, '#c58a52', '#f1d7b5'],
]
const rang = (n) => (RANG.find((r) => r[0].test(n)) || [0, '#b07a4f', '#ecd1ad']).slice(1)

function Ice({ c1, c2, cream }) {
  const g = 'a' + ++gid
  return (
    <svg viewBox="0 0 120 170" aria-hidden="true">
      <defs><linearGradient id={g} x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stopColor={c2} /><stop offset=".45" stopColor={c1} /><stop offset=".75" stopColor={c2} /><stop offset="1" stopColor={c1} /></linearGradient></defs>
      <ellipse cx="60" cy="163" rx="32" ry="5" fill="#6b3f1f" opacity=".16" />
      <rect x="66" y="2" width="7" height="70" rx="3.5" transform="rotate(14 70 40)" fill="#24160d" />
      <path d="M23 56h74l-9 100a7 7 0 0 1-7 6H39a7 7 0 0 1-7-6z" fill={`url(#${g})`} />
      <path d="M28 88c22 12 40-12 64 4M31 120c22 9 36-12 56 0" stroke="#fff" strokeOpacity=".28" strokeWidth="6" fill="none" strokeLinecap="round" />
      <rect x="38" y="66" width="18" height="16" rx="4" fill="#fff" opacity=".28" transform="rotate(-12 47 74)" />
      <rect x="60" y="72" width="17" height="15" rx="4" fill="#fff" opacity=".22" transform="rotate(10 68 80)" />
      <path d="M31 62l7 92" stroke="#fff" strokeOpacity=".45" strokeWidth="4" strokeLinecap="round" />
      <rect x="18" y="50" width="84" height="9" rx="4.5" fill="#fff" opacity=".85" />
      {cream ? (
        <>
          <path d="M20 52c-4-14 8-18 13-19-1-13 16-17 22-10 6-10 24-8 24 4 12-1 20 9 17 25z" fill="#fff8ee" />
          <path d="M30 40c10 4 18-6 28-1s16 4 24-2M26 48c14 3 30-5 50 0" stroke={c1} strokeWidth="3.5" fill="none" strokeLinecap="round" />
        </>
      ) : <path d="M20 52c4-24 76-24 80 0z" fill="#fff" opacity=".45" />}
    </svg>
  )
}
const Cup = ({ c }) => (
  <svg viewBox="0 0 150 130" aria-hidden="true">
    <ellipse cx="72" cy="112" rx="62" ry="12" fill="#6b3f1f" opacity=".13" />
    <ellipse cx="72" cy="106" rx="60" ry="12" fill="#fffaf3" stroke="#ead2b4" strokeWidth="2" />
    <path d="M118 52c22-2 22 32-2 30" stroke="#ead2b4" strokeWidth="11" fill="none" strokeLinecap="round" />
    <path d="M118 52c22-2 22 32-2 30" stroke="#fffaf3" strokeWidth="7" fill="none" strokeLinecap="round" />
    <path d="M28 42h88l-6 46a20 20 0 0 1-20 16H54a20 20 0 0 1-20-16z" fill="#fffaf3" stroke="#ead2b4" strokeWidth="2" />
    <ellipse cx="72" cy="42" rx="44" ry="11" fill={c} />
    <path d="M72 49c-11-5-13-11-8-13 4-1 6 1 8 4 2-3 4-5 8-4 5 2 3 8-8 13z" fill="#fff3e2" opacity=".9" />
  </svg>
)
const Cake = ({ c }) => (
  <svg viewBox="0 0 140 120" aria-hidden="true"><ellipse cx="70" cy="104" rx="60" ry="11" fill="#fffaf3" stroke="#ead2b4" strokeWidth="2" /><path d="M22 66l90-34v62H22z" fill="#f6e2c6" /><path d="M22 66l90-34v14L22 80z" fill={c} /><path d="M22 84h90v12H22z" fill="#d9a46f" /><circle cx="96" cy="30" r="8" fill="#d6453c" /></svg>
)
const Cro = () => (
  <svg viewBox="0 0 140 120" aria-hidden="true"><ellipse cx="70" cy="100" rx="60" ry="11" fill="#fffaf3" stroke="#ead2b4" strokeWidth="2" /><path d="M16 78c10-40 98-40 108 0-14-6-24-4-30 4-6-12-42-12-48 0-6-8-16-10-30-4z" fill="#e0a85a" /><path d="M46 52c6 10 6 22 2 30M70 44v38M94 52c-6 10-6 22-2 30" stroke="#a8692e" strokeWidth="3" fill="none" strokeLinecap="round" /></svg>
)
const Sand = () => (
  <svg viewBox="0 0 140 120" aria-hidden="true"><ellipse cx="70" cy="102" rx="60" ry="11" fill="#fffaf3" stroke="#ead2b4" strokeWidth="2" /><path d="M18 70c0-26 104-26 104 0z" fill="#e4ab63" /><path d="M14 70h112l-6 8H20z" fill="#79b257" /><rect x="18" y="77" width="104" height="7" fill="#f2c94c" /><path d="M18 84h104c0 12-104 12-104 0z" fill="#d79650" /></svg>
)

export default function Art({ nomi = '' }) {
  const [c1, c2] = rang(nomi)
  if (/frappe|ays|ice|limonad|muzli|matcha/i.test(nomi)) return <Ice c1={c1} c2={c2} cream={/frappe/i.test(nomi)} />
  if (/chizkeyk|brauni|tort|keks|desert/i.test(nomi)) return <Cake c={/brauni/i.test(nomi) ? '#5a321e' : '#f4dcae'} />
  if (/kruassan/i.test(nomi)) return <Cro />
  if (/sendvich|panini|burger|hot-?dog|lavash/i.test(nomi)) return <Sand />
  return <Cup c={c1} />
}
