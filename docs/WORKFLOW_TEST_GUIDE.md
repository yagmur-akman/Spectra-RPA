# Spectra v0.4.0 Windows Test Guide

## 1. Güncelleme

ZIP içeriğini mevcut proje klasörünün üzerine çıkarın:

```powershell
cd C:\Users\yagmu\Documents\GitHub\Spectra-RPA
Remove-Item -Recurse -Force node_modules -ErrorAction SilentlyContinue
npm install
npm run typecheck
npm test
```

Beklenen sonuç:

```text
pass 11
fail 0
```

## 2. Terminal workflow demosu

```powershell
npm run workflow:demo
```

Beklenen davranış:

1. Chrome açılır.
2. Counter 0'dan 3'e çıkar.
3. İsim alanı `Yağmur-1`, sonra `Yağmur-2` olur.
4. Alt makro sonucu sayfaya `Workflow complete: ready` olarak eklenir.
5. Tarayıcı kapanır.
6. Rapor `artifacts/runs` klasörüne yazılır.

## 3. Desktop testi

```powershell
npm run desktop
```

Automation Console'da:

1. `Spectra Workflow Demo` otomatik yüklenmelidir.
2. Değişken panelinde `targetCount`, `counter`, `customerName` ve `status` görünmelidir.
3. `customerName` değerini değiştirin.
4. **Makroyu çalıştır** seçeneğine basın.
5. Canlı loglarda `while`, `if`, `times` ve `runMacro` komutlarını görün.

## 4. Workflow Designer testi

1. Sol menüden **Workflow Designer** sayfasına geçin.
2. Bir komut kartına tıklayın.
3. Inspector'da açıklama veya value alanını değiştirin.
4. **Komutu uygula** seçeneğine basın.
5. **Farklı kaydet** ile yeni JSON oluşturun.
6. Kaydedilen makro Automation Console'a otomatik yüklenmelidir.
7. Yeni dosyayı çalıştırın.

## 5. Blok doğrulama testi

Designer'da `endIf` komutunu silip kaydetmeyi deneyin. Spectra, eşleşmeyen blok nedeniyle dosyayı kaydetmemeli ve doğrulama mesajı göstermelidir.

## 6. Hata devam testi

Bir click komutunun target alanını geçersiz yapın ve `Hata politikası` değerini `Devam et` seçin. Makro sonraki komuta geçmeli, ancak nihai sonuç `Başarısız` olmalıdır.
