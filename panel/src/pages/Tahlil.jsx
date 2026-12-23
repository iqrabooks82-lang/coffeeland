import { useEffect, useMemo, useState } from 'react'
import { som } from '../../../src/utils'
import { tahlil, tavsiyalar } from '../tahlil'
import { toshkentKun } from '../db'
import { Chips, ISpark, IWarn, ITrend } from '../ui'

const RANG = ['#c0602a', '#1a7fa3'] // tekshirilgan: rang ko'rmaydiganlar uchun ham farqlanadi
const qisqa = (n) => (n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace('.0', '') + ' mln' : n >= 1e3 ? Math.round(n / 1e3) + ' ming' : String(n))
const sanaQ = (kun) => { const [, m, d] = kun.split('-'); return `${+d}.${m}` }
const kunlarRoyxati = (dan, n) => Array.from({ length: n }, (_, i) => new Date(Date.parse(dan + 'T12:00:00Z') + i * 86400000).toISOString().slice(0, 10))
const surish = (kun, n) => new Date(Date.parse(kun + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10)

// Ustunli grafik: bitta qator ma'lumot, ustiga olib borsa — qiymat
function Ustun({ data, x, y, fmt, belgi, h = 200, rang = RANG[0], label }) {
  const [hov, setHov] = useState(-1)
  const max = Math.max(1, ...data.map(y))
  const qadam = Math.pow(10, Math.floor(Math.log10(max)))
  const top = Math.ceil(max / qadam) * qadam
  const chiz = [0, 0.5, 1].map((k) => top * k)
  const W = 100 / data.length
  const har = Math.max(1, Math.ceil(data.length / 10))
  return (
    <div className="ch" role="img" aria-label={label}>
      <div className="ch-y">{[...chiz].reverse().map((v, i) => <span key={i}>{qisqa(v)}</span>)}</div>
      <div className="ch-p" style={{ height: h }} onMouseLeave={() => setHov(-1)}>
        {chiz.map((v, i) => <i key={i} className="ch-g" style={{ bottom: (v / top) * 100 + '%' }} />)}
        {data.map((r, i) => (
          <div key={i} className={'ch-c' + (hov === i ? ' h' : '')} style={{ left: i * W + '%', width: W + '%' }} onMouseEnter={() => setHov(i)} onTouchStart={() => setHov(i)}>
            <span className="ch-b" style={{ height: (y(r) / top) * 100 + '%', background: rang }} />
          </div>
        ))}
        {hov >= 0 && (
          <div className="tip" style={{ left: `calc(${(hov + 0.5) * W}% )`, bottom: `calc(${(y(data[hov]) / top) * 100}% + 10px)` }}>
            <b>{fmt(data[hov])}</b><span>{x(data[hov])}</span>
          </div>
        )}
      </div>
      <div className="ch-x">{data.map((r, i) => <span key={i} style={{ left: (i + 0.5) * W + '%' }}>{i % har === 0 ? belgi(r) : ''}</span>)}</div>
    </div>
  )
}

function Gorizontal({ data, max, fmt, rang = RANG[0] }) {
  const m = max || Math.max(1, ...data.map((d) => d.v))
  return (
    <ul className="hb">
      {data.map((d, i) => (
        <li key={i} title={d.izoh}>
          <span className="hb-n">{d.n}</span>
          <span className="hb-t"><span style={{ width: Math.max(2, (d.v / m) * 100) + '%', background: d.rang || rang }} /></span>
          <b className="hb-v">{fmt(d.v)}</b>
        </li>
      ))}
    </ul>
  )
}

const TUR = { yaxshi: [ITrend, 'Yaxshi'], diqqat: [IWarn, 'Diqqat'], goya: [ISpark, 'G‘oya'] }

export default function Tahlil({ baza, d, filial, filiallar }) {
  const [davr, setDavr] = useState(30)
  const [l, setL] = useState(null)
  const [jadval, setJadval] = useState(false)
  const bugun = toshkentKun()
  const dan = davr === 1 ? bugun : surish(bugun, -davr)
  const gacha = davr === 1 ? bugun : surish(bugun, -1)
  const oDan = surish(dan, -davr), oGacha = surish(dan, -1)

  useEffect(() => { setL(null); baza.davr(oDan, gacha).then(setL) }, [davr])

  const t = useMemo(() => {
    if (!l) return null
    const f = (o) => !filial || o.filial_id === filial.id
    return tahlil({
      l: l.filter((o) => o.kun >= dan && o.kun <= gacha && f(o)),
      oldingi: l.filter((o) => o.kun >= oDan && o.kun <= oGacha && f(o)),
      kunlar: davr === 1 ? [bugun] : kunlarRoyxati(dan, davr),
      mahsulotlar: d.mahsulotlar, filiallar: filial ? [filial] : filiallar,
    })
  }, [l, filial, davr])
  const tv = useMemo(() => (t ? tavsiyalar(t, { mahsulotlar: d.mahsulotlar, kafe: d.kafe, kunSoni: davr }) : []), [t])

  const davrNomi = davr === 1 ? 'bugun' : `${davr} kun`
  const Delta = ({ v }) => (v == null ? <em className="dl">—</em> : <em className={'dl ' + (v > 0 ? 'up' : v < 0 ? 'down' : '')}>{v > 0 ? '▲' : v < 0 ? '▼' : ''} {Math.abs(v)}%</em>)

  return (
    <>
      <div className="bar">
        <Chips value={davr} onChange={setDavr} items={[[1, 'Bugun'], [7, '7 kun'], [30, '30 kun']]} />
        <p className="hint">{davr === 1 ? 'Bugun, oldingi kun bilan solishtirib' : `Oxirgi ${davr} kun (bugunsiz), oldingi ${davr} kun bilan solishtirib`}{filial ? ` · ${filial.nomi}` : ' · hamma filiallar'}</p>
      </div>
      {t && !baza.namuna && t.k.soni < 30 && (
        <div className="crd nmb"><div><b>Haqiqiy buyurtmalar hali kam ({t.k.soni} ta)</b><p>Tahlil va tavsiyalar bir oylik ma’lumotda qanday ishlashini namunada ko‘ring — mijozga ko‘rsatish uchun qulay.</p></div>
          <button className="b" onClick={() => { location.href = location.pathname + '?namuna#tahlil' }}>Namunada ko‘rish</button></div>
      )}
      {!t ? <div className="skl" /> : <>
        <div className="kpis">
          <div className="kp"><span>Tushum</span><b title={som(t.k.tushum)}>{t.k.tushum >= 1e7 ? (t.k.tushum / 1e6).toFixed(1).replace('.', ',') + ' mln so‘m' : som(t.k.tushum)}</b><Delta v={t.delta.tushum} /></div>
          <div className="kp"><span>Buyurtmalar</span><b>{t.k.soni}</b><Delta v={t.delta.soni} /></div>
          <div className="kp"><span>O‘rtacha chek</span><b>{som(t.k.ortacha)}</b><Delta v={t.delta.ortacha} /></div>
          <div className="kp"><span>Mijozlar</span><b>{t.k.mijozlar}</b><Delta v={t.delta.mijozlar} /></div>
        </div>

        <section className="crd tv">
          <h2><ISpark size={19} /> Tavsiyalar <small>{davrNomi} ma’lumotidan</small></h2>
          <div className="tv-l">
            {tv.map((x, i) => { const [I, nom] = TUR[x.tur]; return (
              <article key={i} className={'tvi ' + x.tur} style={{ '--i': i }}>
                <span className="tvi-i" aria-label={nom}><I size={18} /></span>
                <div><b>{x.sarlavha}</b><p>{x.matn}</p></div>
              </article>
            ) })}
          </div>
        </section>

        <div className="g2">
          {davr > 1 && (
            <section className="crd span2">
              <h2>Kunlik tushum <button className="lnk sm" onClick={() => setJadval(!jadval)}>{jadval ? 'Grafik' : 'Jadval'}</button></h2>
              {jadval ? (
                <div className="tbl-w"><table className="tbl"><thead><tr><th>Kun</th><th>Buyurtma</th><th>Tushum</th></tr></thead>
                  <tbody>{t.kunlik.map((r) => <tr key={r.kun}><td>{sanaQ(r.kun)}</td><td>{r.soni}</td><td>{som(r.tushum)}</td></tr>)}</tbody></table></div>
              ) : <Ustun data={t.kunlik} x={(r) => `${sanaQ(r.kun)} · ${r.soni} ta buyurtma`} y={(r) => r.tushum} fmt={(r) => som(r.tushum)} belgi={(r) => sanaQ(r.kun)} label="Kunlik tushum grafigi" />}
            </section>
          )}
          <section className="crd">
            <h2>Eng ko‘p sotilganlar <small>dona</small></h2>
            <Gorizontal data={t.top.slice(0, 8).map((m) => ({ n: m.nomi, v: m.soni, izoh: som(m.tushum) }))} fmt={(v) => v} />
          </section>
          <section className="crd">
            <h2>Soatlar bo‘yicha <small>olib ketish vaqti</small></h2>
            <Ustun data={t.soatlar.filter((s) => s.soat >= 7 && s.soat <= 22)} x={(r) => `${String(r.soat).padStart(2, '0')}:00–${String(r.soat + 1).padStart(2, '0')}:00`} y={(r) => r.soni} fmt={(r) => `${r.soni} ta`} belgi={(r) => r.soat} h={170} label="Soatlar bo‘yicha buyurtmalar" />
          </section>
          {!filial && t.filiallar.length > 1 && (
            <section className="crd">
              <h2>Filiallar</h2>
              <div className="leg">{t.filiallar.map((f, i) => <span key={f.id}><i style={{ background: RANG[i % 2] }} />{f.nomi}</span>)}</div>
              {[['Tushum', 'tushum', som], ['Buyurtmalar', 'soni', (v) => v + ' ta'], ['O‘rtacha chek', 'ortacha', som]].map(([nom, k, fmt]) => (
                <div key={k} className="cmp"><small>{nom}</small>
                  <Gorizontal data={t.filiallar.map((f, i) => ({ n: f.nomi, v: f[k], rang: RANG[i % 2] }))} fmt={fmt} />
                </div>
              ))}
            </section>
          )}
          <section className="crd">
            <h2>Hafta kunlari <small>kuniga o‘rtacha tushum</small></h2>
            <Gorizontal data={[1, 2, 3, 4, 5, 6, 0].map((i) => t.hafta[i]).filter((h) => h.kun).map((h) => ({ n: h.nom, v: Math.round(h.tushum / h.kun) }))} fmt={(v) => qisqa(v)} />
          </section>
        </div>
      </>}
    </>
  )
}
