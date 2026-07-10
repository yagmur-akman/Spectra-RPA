# Spectra

> **Kurulum düzeltmesi:** Bu paket public npm registry kullanır. Önceki v0.1.0 paketindeki dahili registry bağlantısı kaldırılmıştır. Ayrıntılar: `docs/INSTALL_FIX.md`.


Spectra, web işlemlerini JSON tabanlı makrolarla çalıştırmak için geliştirilen bağımsız bir RPA otomasyon uygulamasıdır.

Bu paket **v0.1.1 Runner** sürümüdür. Henüz masaüstü arayüzü veya tarayıcı kaydedicisi içermez; ilk çalışan otomasyon motorunu içerir.

## Bu sürümde çalışan özellikler

- JSON makro doğrulama
- Playwright ile Chrome veya Chromium başlatma
- `open`, `click`, `type`, `wait` komutları
- CSS, XPath, text, test id, label, placeholder ve role locator desteği
- `${variable}` değişken çözümleme
- `${ENV:VARIABLE_NAME}` ortam değişkeni çözümleme
- Komut bazlı timeout
- Retry desteği
- `continueOnError` desteği
- Hata anında ekran görüntüsü
- Her çalıştırma için JSON raporu
- İnternetsiz çalışan yerel demo
- Başarılı ve başarısız senaryolar için otomatik testler

## Gereksinimler

- Windows 10 veya Windows 11
- Node.js 20 veya üzeri
- npm
- Google Chrome, Microsoft Edge veya Playwright Chromium

Node sürümünü kontrol edin:

```bash
node -v
npm -v
```

## Kurulum

VS Code terminalinde proje klasörünün kökünde çalıştırın:

```bash
npm install
```

Bilgisayarınızda Google Chrome varsa çoğu durumda ek tarayıcı kurulumu gerekmez. Chrome bulunamazsa Playwright Chromium kurun:

```bash
npm run install:browser
```

## İlk test

Yerel test sayfasını açıp tüm ilk sürüm komutlarını çalıştırır:

```bash
npm run demo
```

Beklenen akış:

1. Tarayıcı açılır.
2. Spectra demo sayfası yüklenir.
3. Input alanına `Spectra` yazılır.
4. Butona tıklanır.
5. Sonuç metni görünür.
6. Tarayıcı kapanır.
7. `artifacts/runs` altında JSON raporu oluşur.

## Otomatik testler

```bash
npm test
```

Testler hem başarılı bir makroyu hem de kasıtlı olarak başarısız olan bir komutta ekran görüntüsü oluşturulmasını doğrular.

## Kendi makronuzu çalıştırma

```bash
npm run run -- macros/example-com.json
```

Tarayıcıyı görünmeden çalıştırmak için:

```bash
npm run run -- macros/example-com.json --headless
```

Microsoft Edge kullanmak için:

```bash
npm run run -- macros/example-com.json --browser msedge
```

Özel tarayıcı yolu kullanmak için:

```bash
npm run run -- macros/example-com.json --executable "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
```

Tüm CLI seçenekleri:

```bash
npm run run -- --help
```

## Makro örneği

```json
{
  "name": "Form Test",
  "version": "0.1.0",
  "variables": {
    "baseUrl": "https://example.com",
    "searchText": "Spectra"
  },
  "settings": {
    "headless": false,
    "slowMo": 250,
    "defaultTimeout": 10000,
    "screenshotOnError": true
  },
  "commands": [
    {
      "id": "open-page",
      "command": "open",
      "target": "${baseUrl}"
    },
    {
      "id": "type-search",
      "command": "type",
      "target": "css=input[name='q']",
      "value": "${searchText}"
    },
    {
      "id": "click-submit",
      "command": "click",
      "target": {
        "strategy": "role",
        "role": "button",
        "name": "Search"
      },
      "retry": 1
    },
    {
      "id": "wait-result",
      "command": "wait",
      "target": "text=Results",
      "value": "visible"
    }
  ]
}
```

## Üretilen dosyalar

```text
artifacts/
├── runs/          JSON çalışma raporları
└── screenshots/   Hata ekran görüntüleri
```

Bu klasör Git tarafından takip edilmez.

## Proje belgeleri

- [Geliştirme adımları](docs/PROJECT_STEPS.md)
- [Komut referansı](docs/COMMAND_REFERENCE.md)
- [Windows test rehberi](docs/TEST_GUIDE.md)
- [Mimari](docs/ARCHITECTURE.md)
- [Geliştirme ve test akışı](docs/DEVELOPMENT_WORKFLOW.md)
- [Sürüm geçmişi](CHANGELOG.md)

## Mevcut sürüm

- Ürün: **Spectra**
- Repository: `spectra-rpa`
- Sürüm: `0.1.0-runner`
- Sonraki hedef: `0.2.0-desktop`
