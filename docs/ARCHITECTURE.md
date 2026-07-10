# Spectra Mimari Taslağı

## Genel Yapı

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

## Ana Paketler

### `apps/desktop`

Electron ana süreç ve React kullanıcı arayüzü.

### `apps/recorder-extension`

Tarayıcı hareketlerini kaydeden Chrome eklentisi.

### `packages/automation-engine`

Makro komutlarını sırayla çalıştıran çekirdek motor.

### `packages/command-handlers`

Her komut türünün uygulamasını içerir.

### `packages/locator-generator`

Element locator üretimi ve fallback algoritmaları.

### `packages/macro-schema`

Makro JSON şeması ve doğrulama kuralları.

### `packages/variable-engine`

Değişken çözümleme, koşullar ve döngüler.

### `packages/shared`

Uygulamalar arasında kullanılan ortak tipler ve yardımcı fonksiyonlar.

## Güvenlik İlkeleri

- Şifreler düz metin olarak makro dosyasına yazılmamalıdır.
- Electron renderer doğrudan Node.js yetkilerine sahip olmamalıdır.
- IPC mesajları doğrulanmalıdır.
- Harici makro dosyaları şema doğrulamasından geçirilmelidir.
- JavaScript çalıştırma komutları varsayılan olarak kısıtlanmalıdır.
