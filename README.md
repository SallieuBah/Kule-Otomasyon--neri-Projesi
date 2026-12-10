# Soğutma Kulesi Fan Otomasyonu (VFD) Tasarruf Hesaplayıcı — VAT Enerji

## Komutlar
- `npm install` — bağımlılıkları kur
- `npm run dev` — yerelde çalıştır (http://localhost:5173)
- `npm test` — hesap motoru testleri (Tristone referans vakası dahil)
- `npm run build` — `dist/` klasörüne yayına hazır statik site üretir

## Yayına alma
`dist/` klasörünü Netlify Drop (app.netlify.com/drop) sayfasına sürükleyip bırakmak yeterlidir.
Vercel / GitHub Pages için build komutu `npm run build`, çıktı klasörü `dist`.

## Yapı
- `src/calc/` — hesap motoru (UI'dan bağımsız, birim testli)
- `src/steps/` — 5 adımlı sihirbaz ekranları
- `src/export/` — Excel (formüllü), Word rapor metni, PNG, M&V paragrafı
- Veriler tarayıcıda (localStorage) saklanır; .json olarak dışa/içe aktarılabilir.

## Bilgisayara uygulama olarak yükleme (PWA)
Site açıkken üst çubuktaki **“Uygulamayı yükle”** düğmesine basın (Chrome / Edge).
Düğme tek tıkla kurulum sunmazsa: Chrome/Edge adres çubuğundaki “Yükle” simgesi,
Safari (Mac) Dosya → Dock'a Ekle. Yüklenen uygulama ayrı pencerede açılır, internet
olmadan da çalışır (iklim verisi indirme ve konum arama hariç). Yeni sürümler
yayınlandığında uygulama bir sonraki açılışta kendini günceller.
