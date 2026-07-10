# v0.6.0 Doğrulama Özeti

- TypeScript strict typecheck: başarılı
- Production build: başarılı
- Renderer JavaScript syntax: başarılı
- Desktop/Bridge/Recorder/Workflow statik ve entegrasyon kontrolleri: 6/6
- Debugger pause, step, retry, screenshot ve IPC kontrolleri: 4/4
- Workflow şema testi: 1/1
- HTML/Renderer element ID eşleşmesi: 108/108
- Dahili npm registry referansı: bulunamadı

Tarayıcı kullanan tüm testleri çalıştırmak için yerel makinede Google Chrome veya `npm run install:browser` ile Playwright Chromium gereklidir. Tam test komutu:

```powershell
npm test
```
