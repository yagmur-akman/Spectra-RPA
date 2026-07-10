# Spectra v0.5.0 Yükseltme Rehberi

## 1. Dosyaları güncelle

ZIP içeriğini mevcut Spectra proje klasörünün üzerine çıkarın.

## 2. Bağımlılıkları temiz kur

```powershell
Remove-Item -Recurse -Force node_modules -ErrorAction SilentlyContinue
npm install
npm run typecheck
npm test
```

Beklenen sonuç: `pass 13`, `fail 0`.

## 3. Chrome extension'ı yeniden yükle

`chrome://extensions` → Spectra Recorder → **Yeniden yükle**.

Popup'ta `Recorder v0.5.0` görünmelidir.

## 4. Desktop bridge'i kontrol et

```powershell
npm run desktop
```

Desktop → **Macro Library** sayfasında bridge online görünmelidir. Kullanılan port 47651 ile 47660 arasında olur.

## 5. Aktarım yap

Recorder kaydını durdurduktan sonra popup'taki **Desktop'a gönder** butonuna basın. Dosya otomatik olarak `macros/library` klasörüne kaydedilir.

## Sorun giderme

### Desktop çevrimdışı

- Spectra Desktop'ın açık olduğundan emin olun.
- Extension'ı `chrome://extensions` ekranından yeniden yükleyin.
- Windows Güvenlik Duvarı uyarısı çıkarsa yalnızca özel/yerel erişime izin verin. Bridge dış ağda dinlemez.
- Portları kullanan başka bir Spectra süreci varsa tüm Spectra pencerelerini kapatıp yeniden açın.

### Buton pasif

- En az bir komut kaydedilmiş olmalıdır.
- Popup'ta `Spectra Desktop bağlı` görünmelidir.

### Makro listede görünmüyor

- Macro Library'de **Yenile** butonuna basın.
- `macros/library` klasörünü kontrol edin.
- JSON geçersizse kütüphanede kırmızı hata kartı görünür.
