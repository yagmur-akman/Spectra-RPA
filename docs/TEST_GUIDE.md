# Spectra v0.1.0 Test Rehberi

Bu sürümü Windows ve VS Code üzerinde aşağıdaki sırayla test edin.

## 1. Projeyi açın

ZIP dosyasını ayrı bir klasöre çıkarın ve VS Code ile `spectra-v0.1.0-runner` klasörünü açın.

Terminalin doğru klasörde olduğunu kontrol edin:

```powershell
Get-Location
```

## 2. Bağımlılıkları kurun

```powershell
npm install
```

## 3. Tip kontrolü

```powershell
npm run typecheck
```

Beklenen sonuç: TypeScript hatası olmadan komut tamamlanır.

## 4. Otomatik testler

```powershell
npm test
```

Beklenen sonuç:

```text
# pass 2
# fail 0
```

Chrome bulunamazsa önce şunu çalıştırın:

```powershell
npm run install:browser
```

Ardından tekrar:

```powershell
npm test
```

## 5. Görsel demo

```powershell
npm run demo
```

Beklenen davranış:

1. Chrome veya Chromium açılır.
2. `Spectra Runner Demo` sayfası görünür.
3. Input alanına `Spectra` yazılır.
4. `Makroyu tamamla` butonuna tıklanır.
5. `Automation complete: Spectra` sonucu görünür.
6. Yaklaşık 1,5 saniye sonra tarayıcı kapanır.

## 6. Raporu kontrol edin

Demo sonrasında aşağıdaki klasörü açın:

```text
artifacts/runs
```

Bir JSON raporu oluşmalıdır. Komutların tamamının durumu `success` olmalıdır.

## 7. Hata ekran görüntüsünü kontrol edin

`npm test` kasıtlı bir hata senaryosu da çalıştırır. Aşağıdaki klasörde PNG bulunmalıdır:

```text
artifacts/test-runs/screenshots
```

## Sorun bildirirken gönderilecekler

- Terminaldeki hata metninin tamamı
- `node -v` çıktısı
- `npm -v` çıktısı
- Oluştuysa ilgili `artifacts/runs/*.json` raporu
- Oluştuysa hata ekran görüntüsü
