# Spectra Architecture — v0.4.0

```text
Chrome Recorder Extension
        │
        ▼
Spectra JSON Macro
        │
        ├──────────────► Workflow Designer
        │                  │
        │                  ▼
        │              Validated JSON
        ▼
Desktop Electron UI ──► Runner Worker Process
                             │
                             ▼
                    Workflow Engine
                    ├─ Variable Engine
                    ├─ Block Mapper
                    ├─ Command Handlers
                    ├─ Submacro Runtime
                    └─ Playwright Browser
                             │
                             ▼
                    Reports + Screenshots
```

## Desktop

Electron main process yalnızca güvenli IPC uçlarını açar. Renderer doğrudan Node.js API'lerine erişmez. Runner ayrı child process'te çalışır; bu nedenle tarayıcı otomasyonu masaüstü arayüzünü kilitlemez.

## Workflow Engine

Workflow Engine komut listesini çalıştırmadan önce blok sınırlarını çıkarır:

- `if` → `else` / `endIf`
- `while` → `endWhile`
- `times` → `endTimes`

Bu harita, iç içe blokların güvenli biçimde atlanmasını veya tekrarlanmasını sağlar.

## Variable Engine

Tek bir değişken havuzu ana makro, döngüler ve alt makrolar arasında paylaşılır. Desktop çalışma öncesi override değerlerini Runner worker'a gönderir. Nihai değerler rapora eklenir.

## Submacro Runtime

`runMacro` çağrıları yeni tarayıcı açmaz. Mevcut Page ve değişken havuzu kullanılır. Göreli yollar çağıran makronun klasöründen çözülür; çağrı zinciri döngüsel referanslara ve aşırı derinliğe karşı korunur.

## Validation

Macro Schema şunları Runner başlamadan önce doğrular:

- Komut adları ve benzersiz ID'ler
- Locator yapısı ve fallback derinliği
- Koşul operatörleri
- Değişken tipleri
- Blok açma/kapatma eşleşmeleri
- Timeout, retry ve iteration sınırları

## v0.5.0 Desktop/Extension Bridge

```text
Spectra Recorder Popup
        │ POST /api/recordings/import
        ▼
127.0.0.1:47651–47660
RecorderBridgeServer
        │ schema validation
        ▼
macros/library/*.json
        │ fs.watch
        ▼
Macro Library UI + Recent Sessions
```

Bridge dış ağ arayüzlerine bağlanmaz. Desktop ilk uygun portu seçer; extension port aralığını otomatik tarar. Aktarımlar `MacroLibraryService` tarafından doğrulanır ve oturum metadatası `storage/recorder-sessions.json` içinde tutulur.
