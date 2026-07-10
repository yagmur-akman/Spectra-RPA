# Spectra Mimari Taslağı

## v0.1.0 çalışan yapı

```text
JSON Macro File
      |
      v
CLI Runner
      |
      +-- Macro Schema Validation
      +-- Variable Interpolation
      +-- Command Loop
      +-- Retry / Timeout / Error Policy
      |
      v
Command Handlers
      |
      +-- open
      +-- click
      +-- type
      +-- wait
      |
      v
Locator Resolver
      |
      +-- CSS
      +-- XPath
      +-- Text
      +-- ARIA Role
      +-- Test ID
      +-- Label
      +-- Placeholder
      |
      v
Playwright Browser Driver
      |
      +-- Chrome
      +-- Edge
      +-- Chromium

Artifacts
      +-- JSON Run Reports
      +-- Failure Screenshots
```

## Hedef genel yapı

```text
Electron Desktop Application
        |
        +-- React User Interface
        |
        +-- IPC Communication
        |
        +-- Automation Engine
                |
                +-- Playwright Browser Driver
                +-- Command Handlers
                +-- Locator Resolver
                +-- Variable Engine
                +-- Logger
                +-- Screenshot Manager

Chrome Recorder Extension
        |
        +-- Content Script
        +-- Background Service Worker
        +-- Locator Generator
        +-- Desktop Communication Layer
```

## Ana paketler

### `apps/runner`

v0.1.0 ile eklenen komut satırı uygulaması. JSON dosyasını alır ve otomasyon motorunu çalıştırır.

### `apps/desktop`

v0.2.0 aşamasında geliştirilecek Electron ana süreç ve React kullanıcı arayüzü.

### `apps/recorder-extension`

Tarayıcı hareketlerini kaydedecek Chrome eklentisi.

### `packages/automation-engine`

Makro komutlarını sırayla çalıştırır; tarayıcı yaşam döngüsü, retry, rapor ve ekran görüntüsü süreçlerini yönetir.

### `packages/command-handlers`

Her komut türünün Playwright uygulamasını ve locator çözümleyicisini içerir.

### `packages/macro-schema`

Makro TypeScript tiplerini ve çalışma zamanı doğrulama kurallarını içerir.

### `packages/variable-engine`

Gelişmiş değişken, koşul ve döngü motoru v0.5.0 aşamasında bu pakete taşınacaktır. v0.1.0 basit interpolation desteğini `shared` paketinde sağlar.

### `packages/shared`

Logger, dosya adı güvenliği, artifact dizini ve interpolation yardımcılarını içerir.

## Güvenlik ilkeleri

- Şifreler düz metin olarak makro dosyasına yazılmamalıdır.
- Hassas değerler `${ENV:VARIABLE_NAME}` formatıyla ortam değişkenlerinden alınmalıdır.
- Harici makro dosyaları çalıştırılmadan önce doğrulanır.
- JavaScript çalıştırma komutu bu sürümde bulunmaz.
- Electron renderer ileride doğrudan Node.js yetkilerine sahip olmayacaktır.
- IPC mesajları ileride şema doğrulamasından geçirilecektir.
