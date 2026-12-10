import { computeProject } from '../results';
import { fmt } from '../ui/kit';
import type { Project } from '../types';

const FONT = "'Times New Roman', Times, serif";
const BORDER = 'border:1px solid #000';
const HEAD_BG = '#4472C4';

/** Etüt raporu tablo biçimi: mavi başlık, beyaz kalın yazı, siyah kenarlık, Times New Roman, ortalı */
const tbl = (head: string[], rows: (string | number)[][], boldLast = false, leftFirst = false) =>
  `<table align="center" cellspacing="0" cellpadding="0" style="border-collapse:collapse;margin:6pt auto;line-height:1.15;mso-line-height-rule:exactly;font-family:${FONT};font-size:11pt;mso-table-layout-alt:fixed">
<thead><tr style="page-break-inside:avoid">${head.map(h => `<th style="${BORDER};background:${HEAD_BG};mso-shading:${HEAD_BG};color:#FFFFFF;font-weight:bold;text-align:center;vertical-align:middle;padding:3pt 6pt;line-height:1.15;font-family:${FONT}">${h}</th>`).join('')}</tr></thead>
<tbody>${rows.map((r, i) => `<tr style="page-break-inside:avoid">${r.map((c, j) => `<td style="${BORDER};padding:1pt 6pt;line-height:1.15;white-space:nowrap;font-family:${FONT};text-align:${leftFirst && j === 0 ? 'left' : 'center'};${boldLast && i === rows.length - 1 ? 'font-weight:bold;' : ''}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

export function mvParagraph(p: Project) {
  const names = p.towers.map(t => t.name).join(', ');
  return `Tasarrufun doğrulanması için IPMVP (Uluslararası Performans Ölçüm ve Doğrulama Protokolü) Opsiyon B – “Uygulamanın İzole Edilmesi, Tüm Parametrelerin Ölçülmesi” yaklaşımı önerilmektedir. Ölçüm sınırı, ${names} fan motorlarının besleme hattıdır. Uygulama öncesinde fan motorlarının aktif gücü en az iki hafta boyunca 15 dakikalık aralıklarla enerji analizörü ile kaydedilerek referans (baz) tüketim belirlenmeli, aynı dönemde kule çıkış suyu sıcaklığı ve dış hava yaş termometre sıcaklığı da kaydedilmelidir. VFD ve sıcaklık kontrollü otomasyon devreye alındıktan sonra, sürücü üzerindeki enerji sayacı veya kalıcı bir enerji analizörü ile en az bir yıl süreyle sürekli ölçüm yapılmalıdır. Raporlama dönemindeki tasarruf, referans dönem tüketiminin yaş termometre sıcaklığı ve çalışma saatine göre raporlama dönemi koşullarına düzeltilmesi (rutin ayarlama) ile ölçülen tüketim arasındaki fark olarak hesaplanacaktır. Isıl yükte veya set değerinde kalıcı bir değişiklik olması halinde rutin dışı ayarlama yapılmalıdır.`;
}

export function buildReportHtml(p: Project) {
  const R = computeProject(p)!, F = R.finance;
  const anyThermo = p.towers.some(t => t.control === 'thermostat');
  const ctrlText = p.towers.map(t => `${t.name} ${t.control === 'continuous' ? 'hava koşullarından bağımsız olarak sürekli tam devirde' : 'su sıcaklığına bağlı termostatlı aç-kapa kontrolüyle'}`).join('; ');
  const towerParams = p.towers.map(t => `${t.name} fan motorunun ölçülen aktif gücü ${fmt(t.pMeasured, 2)} kW${t.pNameplate ? ` (etiket gücü ${fmt(t.pNameplate, 1)} kW)` : ''}, yıllık çalışma süresi ${fmt(t.hours)} saat, soğuk su set değeri ${fmt(t.tSet, 1)} °C`).join('; ');
  const paras = [
    `<h3 style="font-family:${FONT};font-size:12pt;font-weight:bold">Soğutma Kulesi Fanlarına Değişken Hızlı Sürücü (VFD) ve Sıcaklık Kontrollü Otomasyon Uygulanması</h3>`,
    `<p><b>Mevcut durum:</b> ${p.site.name} tesisinde yapılan incelemede soğutma kulesi fanlarının mevcut durumda ${ctrlText} çalıştığı tespit edilmiştir. ${towerParams} olarak belirlenmiştir. Soğutma kulesi kapasitesi en sıcak ve nemli tasarım koşullarına göre seçildiğinden, yılın büyük bölümünde dış hava yaş termometre sıcaklığı tasarım değerinin altında kalmakta ve fanların tam devirde çalışmasına ihtiyaç duyulmamaktadır.</p>`,
    `<p><b>Öneri:</b> Kule fan motorlarına değişken hızlı sürücü (VFD) uygulanması ve fan hızının kule çıkış suyu sıcaklığını set değerinde tutacak şekilde PID kontrolle otomatik ayarlanması önerilmektedir. Fan gücü, fan hızının yaklaşık ${fmt(p.towers[0].n, 1)}. kuvvetiyle değiştiğinden, hızdaki küçük azalmalar dahi önemli enerji tasarrufu sağlamaktadır. Minimum hızın (%${fmt(p.towers[0].nMin * 100)}) altındaki ihtiyaçlarda fan aç-kapa çalıştırılacaktır.</p>`,
    `<p><b>Hesaplama yöntemi:</b> Tasarruf, “bin yöntemi” ile hesaplanmıştır. Tesis konumuna ait saatlik yaş termometre sıcaklıkları (${p.climate!.source}) 2 °C'lik aralıklara ayrılmış, her aralık için kulenin gerekli yaklaşma değerine göre ihtiyaç duyulan hava debisi, fan hızı ve VFD'li durumdaki fan gücü hesaplanmıştır. Hesaplamalarda tasarım yaklaşması ${fmt(p.towers[0].aDesign, 1)} K, ısıl yük oranı ${fmt(p.towers[0].lf, 2)}, VFD verimi %${fmt(p.towers[0].etaVfd * 100)} kabul edilmiştir. Bin bazında hesap sonuçları Tablo 2'de verilmiştir.</p>`,
    anyThermo ? `<p>Mevcut durumda termostatlı aç-kapa kontrolü bulunan kulelerde fanlar serin dönemlerde kısmen devre dışı kaldığından, mevcut tüketim buna göre düşürülerek hesaplanmış; bu kulelerde VFD tasarrufu sürekli çalışan kulelere kıyasla daha düşük çıkmıştır.</p>` : '',
    `<p><b>Sonuç:</b> Uygulama ile fanların yıllık elektrik tüketiminin ${fmt(R.eCurrent)} kWh'ten ${fmt(R.eVfd)} kWh'e düşmesi, böylece yılda <b>${fmt(R.saving)} kWh</b> (%${fmt(R.savingPct * 100)}) elektrik enerjisi tasarrufu sağlanması öngörülmektedir. ${fmt(p.econ.price, 2)} TL/kWh birim fiyat ile yıllık parasal tasarruf <b>${fmt(F.savingTl)} TL</b>, toplam ${fmt(R.investment)} TL yatırım için basit geri ödeme süresi <b>${fmt(F.payback, 1)} yıl</b>dır. %${fmt(p.econ.discountRate * 100, 1)} iskonto oranı ve ${p.econ.lifeYears} yıllık ekonomik ömür için net bugünkü değer ${fmt(F.npv)} TL olarak hesaplanmıştır. Uygulama ile yılda ${fmt(F.co2, 1)} ton CO₂ emisyonu azaltımı sağlanacaktır.</p>`,
    `<p style="text-align:center"><b>Tablo 1.</b> Fizibilite özeti</p>`,
    tbl(['Parametre', 'Değer', 'Birim'], [
      ['Mevcut yıllık tüketim', fmt(R.eCurrent), 'kWh/yıl'], ["VFD'li yıllık tüketim", fmt(R.eVfd), 'kWh/yıl'],
      ['Yıllık enerji tasarrufu', `${fmt(R.saving)} (%${fmt(R.savingPct * 100)})`, 'kWh/yıl'], ['Yıllık parasal tasarruf', fmt(F.savingTl), 'TL/yıl'],
      ...p.econ.items.filter(i => i.amount).map(i => [`Yatırım – ${i.name}`, fmt(i.amount), 'TL']),
      ['Toplam yatırım', fmt(R.investment), 'TL'], ['Basit geri ödeme süresi', fmt(F.payback, 1), 'yıl'],
      [`Net bugünkü değer (${p.econ.lifeYears} yıl)`, fmt(F.npv), 'TL'], ['CO₂ azaltımı', fmt(F.co2, 1), 'ton/yıl']], false, true),
    ...R.towers.map(({ t, r }, i) => `<p style="text-align:center"><b>Tablo ${2 + i}.</b> ${t.name} – bin bazında enerji hesabı</p>` +
      tbl(['Twb bini (°C)', 'Saat', 'Fan hızı (%)', 'P mevcut (kW)', "P VFD'li (kW)", 'E mevcut (kWh)', "E VFD'li (kWh)", 'Tasarruf (kWh)'],
        [...r.rows.map(x => [x.label, fmt(x.hours), fmt(x.N * 100), fmt(x.pCurrent, 2), fmt(x.pVfd, 2), fmt(x.eCurrent), fmt(x.eVfd), fmt(x.saving)]),
         ['Toplam', fmt(t.hours), '', '', '', fmt(r.eCurrent), fmt(r.eVfd), fmt(r.saving)]], true)),
    `<p style="text-align:center"><b>Tablo ${2 + R.towers.length}.</b> Duyarlılık analizi (±%20)</p>`,
    tbl(['Parametre', 'Geri ödeme −%20 (yıl)', 'Geri ödeme +%20 (yıl)', 'NBD −%20 (TL)', 'NBD +%20 (TL)'],
      R.sens.map(s => [{ savingKwh: 'Enerji tasarrufu', price: 'Elektrik fiyatı', investment: 'Yatırım tutarı' }[s.param], fmt(s.low.payback, 2), fmt(s.high.payback, 2), fmt(s.low.npv), fmt(s.high.npv)]), false, true),
    `<p><b>Ölçüm ve doğrulama:</b> ${mvParagraph(p)}</p>`,
  ];
  return `<div style="font-family:${FONT};font-size:12pt;line-height:1.5;text-align:justify">${paras.join('\n').replace(/<p>/g, `<p style="font-family:${FONT};font-size:12pt;margin:0 0 6pt">`)}</div>`;
}

export async function copyReport(p: Project) {
  const html = buildReportHtml(p);
  const text = new DOMParser().parseFromString(html, 'text/html').body.innerText;
  if (navigator.clipboard && 'write' in navigator.clipboard && typeof ClipboardItem !== 'undefined') {
    await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([text], { type: 'text/plain' }) })]);
  } else {
    await navigator.clipboard.writeText(text);
  }
}
