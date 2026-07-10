# Spectra v1.0.0 — Stable Beta

Spectra; Chrome işlemlerini kaydeden, dayanıklı JSON workflow'lara dönüştüren ve Playwright tabanlı masaüstü Runner ile çalıştıran bağımsız bir RPA stüdyosudur.

## v1.0.0 ile gelenler

- Yeni **Graphite Studio** arayüzü: nötr koyu yüzeyler ve kontrollü bordo vurgu
- İsteğe bağlı **Warm Studio** tema seçeneği
- İlk açılış onboarding ekranı
- Demo, Recorder ve Macro Library için hızlı başlangıç seçenekleri
- Kalıcı tema ve onboarding ayarları
- Tek tık JSON tanılama raporu
- Bridge, Recorder, makro ve artifact klasörü sağlık kontrolleri
- Renderer beklenmedik şekilde kapanırsa güvenli yeniden yükleme
- Main process için uncaught exception / rejection koruması
- Desktop ve Recorder extension için uyumlu v1 görsel dili
- Installer, portable build, backup, retention ve release araçlarının korunması
- Runner, Workflow Engine, Debugger, Recorder Bridge ve Locator Intelligence regresyonları

## Kurulum / güncelleme

ZIP içeriğini mevcut `Spectra-RPA` klasörünün üzerine çıkarın. Ardından:

```powershell
Remove-Item -Recurse -Force node_modules -ErrorAction SilentlyContinue
npm install
npm run typecheck
npm test
npm run desktop
```

Playwright Chromium eksikse:

```powershell
npm run install:browser
npm test
```

## İlk açılış

Spectra ilk açılışta üç seçenek sunar:

- **Demo ile başla:** Workflow, debugger ve Runner akışını yükler.
- **Recorder kurulumu:** Extension kurulum ekranını açar.
- **Kütüphaneyi aç:** Örnek ve kaydedilmiş makroları listeler.

Onboarding tamamlandı bilgisi `storage/settings.json` içinde saklanır.

## Tema

`Ayarlar & Yedekleme → Arayüz teması` bölümünde:

- **Graphite Studio:** Varsayılan, nötr ve profesyonel koyu tema
- **Warm Studio:** Bordo/kahve ağırlıklı alternatif tema

## Tanılama raporu

`Ayarlar & Yedekleme → Tanılama ve destek` alanındaki buton şu bilgileri JSON olarak kaydeder:

- Spectra sürümü ve çalışma modu
- Platform ve mimari
- Desktop/Extension bridge durumu
- Makro ve son çalışma sayıları
- Veri, Recorder, makro ve artifact klasörü kontrolleri
- Kalıcı çalışma ayarları

Rapor parola, form değeri veya makro içeriği toplamaz.

## Extension güncellemesi

Chrome'da `chrome://extensions` sayfasını açıp Spectra Recorder kartındaki **Yeniden yükle** simgesine basın. Popup başlığında şu görünmelidir:

```text
Recorder v1.0.0
```

İlk kurulumda şu klasörü yükleyin:

```text
apps/recorder-extension
```

## Installer ve portable build

```powershell
npm run release:win:installer
npm run release:win:portable
```

Çıktılar:

```text
release/installer/Spectra-1.0.0-Setup.exe
release/portable/Spectra-1.0.0-Portable.exe
```

## Demo komutları

```powershell
npm run demo
npm run workflow:demo
npm run intelligence:demo
```

## Dokümantasyon

- `docs/GETTING_STARTED_V1.md`
- `docs/BETA_TEST_CHECKLIST.md`
- `docs/COMMAND_REFERENCE.md`
- `docs/PACKAGING_TEST_GUIDE.md`
