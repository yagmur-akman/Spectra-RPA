# Spectra v1.0.0 Packaging Test Rehberi

## 1. Kaynak doğrulama

```powershell
npm install
npm run typecheck
npm test
```

Beklenen sonuç:

```text
10/10 test files passed
27 tests passed
```

## 2. Kalıcı ayarlar

```powershell
npm run desktop
```

- Ayarlar & Yedekleme sayfasını açın.
- Tarayıcıyı Edge olarak değiştirin.
- Timeout değerini değiştirin.
- Ayarları kaydedin.
- Spectra'yı kapatıp yeniden açın.
- Değerlerin korunduğunu doğrulayın.

## 3. Yedekleme

- Bir makroyu `macros/library` içine ekleyin.
- **Yedek oluştur** butonuna basın.
- `.spectra-backup` dosyasını kaydedin.
- Makroyu geçici olarak silin.
- **Yedeği geri yükle** butonuna basın.
- Makronun kütüphaneye döndüğünü doğrulayın.

## 4. Temizlik politikası

- Saklama sınırlarını küçük değerlerle kaydedin.
- **Şimdi temizle** butonuna basın.
- Silinen rapor ve screenshot sayısının gösterildiğini doğrulayın.

## 5. Extension release

```powershell
npm run release:prepare
```

Şu klasör oluşmalı:

```text
release/extension/Spectra-Recorder-v1.0.0
```

## 6. Windows installer

```powershell
npm run release:win:installer
```

Beklenen çıktı:

```text
release/installer/Spectra-1.0.0-Setup.exe
```

Installer'ı çalıştırın ve:

- kurulum dizini seçimini,
- masaüstü kısayolunu,
- Başlat menüsü kısayolunu,
- uygulama ikonunu,
- uygulamanın açılmasını

doğrulayın.

## 7. Portable

```powershell
npm run release:win:portable
```

Beklenen çıktı:

```text
release/portable/Spectra-1.0.0-Portable.exe
```

Portable uygulamayı kurulum yapmadan açın ve demo makrosunu çalıştırın.
