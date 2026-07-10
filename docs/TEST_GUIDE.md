# Spectra v0.2.0 Windows Test Rehberi

## 1. Temiz kurulum

```powershell
Remove-Item -Recurse -Force node_modules -ErrorAction SilentlyContinue
npm install
```

## 2. Kod kontrolleri

```powershell
npm run typecheck
npm test
```

Beklenen sonuç: `pass 4`, `fail 0`.

## 3. Masaüstü uygulaması

```powershell
npm run desktop
```

Uygulama açılınca demo makrosu otomatik görünmelidir.

## 4. Başarılı akış

- Tarayıcı kanalı: Google Chrome
- Headless: kapalı
- Slow motion: 250 ms
- Makroyu çalıştır

Beklenen: Chrome açılır, demo tamamlanır, canlı log akar ve sonuç başarılı olur.

## 5. Durdurma akışı

- Makroyu yeniden çalıştırın.
- Tarayıcı açıkken Durdur'a basın.

Beklenen: uygulama donmaz, tarayıcı kapanır, durum Durduruldu olur ve rapor üretilir.

## 6. Artifact butonları

Sol menüdeki `Rapor klasörü` ve `Ekran görüntüleri` butonları doğru Windows klasörlerini açmalıdır.

## Sorun giderme

Chrome bulunamazsa:

```powershell
npm run install:browser
```

Sonra uygulamada Playwright Chromium seçin.
