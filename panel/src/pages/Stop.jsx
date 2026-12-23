import { useMemo, useState } from 'react'
import { som } from '../../../src/utils'
import ProductImage from '../../../src/components/ProductImage'
import { Toggle, Chips, ISearch, Bosh } from '../ui'

// Stop-list: tanlangan filialda tugagan mahsulotlar. Mini-app'da darhol "Tugagan" bo'lib ko'rinadi.
export default function Stop({ baza, d, setD, filial, filiallar, toast }) {
  const [kat, setKat] = useState(0)
  const [q, setQ] = useState('')
  const [band, setBand] = useState(0)
  const [fid, setFid] = useState(filial?.id || filiallar[0]?.id)
  const f = filial || filiallar.find((x) => x.id === fid)
  const tugagan = useMemo(() => new Set(d.filial_tugagan.filter((x) => x.filial_id === f?.id).map((x) => x.mahsulot_id)), [d, f])
  const list = d.mahsulotlar.filter((p) => p.faol !== false && (!kat || p.kategoriya_id === kat) && p.nomi.toLowerCase().includes(q.trim().toLowerCase()))

  const almash = async (p, bor) => {
    setBand(p.id)
    const eski = d.filial_tugagan
    const yangi = eski.filter((x) => !(x.filial_id === f.id && x.mahsulot_id === p.id)).concat(bor ? [] : [{ filial_id: f.id, mahsulot_id: p.id }])
    setD((x) => ({ ...x, filial_tugagan: yangi }))
    try { await baza.tugadi(f.id, p.id, !bor); toast(bor ? `${p.nomi} — yana bor` : `${p.nomi} — tugadi (${f.nomi})`) }
    catch (e) { setD((x) => ({ ...x, filial_tugagan: eski })); toast(e.message) } finally { setBand(0) }
  }
  const hammasiQaytar = async () => {
    for (const id of tugagan) { await baza.tugadi(f.id, id, false) }
    setD((x) => ({ ...x, filial_tugagan: x.filial_tugagan.filter((y) => y.filial_id !== f.id) })); toast('Hammasi yana bor')
  }

  if (!f) return <Bosh>Avval «Filiallar» bo‘limida filial qo‘shing</Bosh>
  return (
    <>
      <div className="bar">
        <div className="bar-l">
          {!filial && filiallar.length > 1 && <Chips value={f.id} onChange={setFid} items={filiallar.map((x) => [x.id, x.nomi])} />}
          <p className="lead">{tugagan.size ? <><b>{tugagan.size} ta</b> mahsulot {f.nomi}da tugagan</> : <>{f.nomi}da hamma mahsulot bor</>}</p>
        </div>
        {tugagan.size > 0 && <button className="b ghost" onClick={hammasiQaytar}>Hammasini qaytarish</button>}
      </div>
      <div className="filtr">
        <label className="srch"><ISearch size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Mahsulot qidirish" /></label>
        <Chips value={kat} onChange={setKat} items={[[0, 'Hammasi'], ...d.kategoriyalar.map((k) => [k.id, k.nomi])]} />
      </div>
      <div className="stops">
        {list.map((p) => {
          const bor = !tugagan.has(p.id) && p.mavjud !== false
          return (
            <div key={p.id} className={'stp' + (bor ? '' : ' off')}>
              <div className="stp-i"><ProductImage p={p} /></div>
              <div className="stp-t"><b>{p.nomi}</b><small>{som(p.aksiya_narx ?? p.narx)}{p.mavjud === false ? ' · hamma filialda o‘chirilgan' : ''}</small></div>
              <span className={'st ' + (bor ? 'ok' : 'no')}>{bor ? 'Bor' : 'Tugadi'}</span>
              <Toggle on={bor} disabled={band === p.id || p.mavjud === false} onChange={(v) => almash(p, v)} label={`${p.nomi}: bor/tugadi`} />
            </div>
          )
        })}
        {!list.length && <Bosh>Hech narsa topilmadi</Bosh>}
      </div>
    </>
  )
}
