# v0.7.0 → v0.7.1

## Güncelleme

```powershell
Remove-Item -Recurse -Force node_modules -ErrorAction SilentlyContinue
npm install
npm run typecheck
npm test
npm run desktop
```

## Extension

`chrome://extensions` sayfasında Spectra Recorder kartındaki yeniden yükle simgesine basın. Popup'ta `Recorder v0.7.1` görünmelidir.

## Görsel kontrol listesi

- Input ve textarea alanlarında mavi focus rengi bulunmamalı.
- Autofill uygulanmış alanlar koyu kahve yüzeyde görünmeli.
- Ana çalışma alanı v0.7.0'a göre daha koyu olmalı.
- Sidebar ve aksiyon butonlarında çizgisel ikonlar görünmeli.
- Extension popup ve kayıt overlay'i masaüstü paletiyle uyumlu olmalı.
- Chrome toolbar Spectra ikonu bordo-krem görünmeli.
