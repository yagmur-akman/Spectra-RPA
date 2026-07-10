# v1.0.0 Doğrulama Özeti

Doğrulanan alanlar:

- TypeScript strict typecheck
- Renderer JavaScript syntax
- 10 test dosyası / 27 test
- Kalıcı settings normalizasyonu ve dosyaya yazma
- Makro ve Recorder geçmişi yedekleme/geri yükleme
- Artifact retention cleanup
- NSIS ve portable build metadata
- Extension extraResources yapılandırması
- Release extension workspace
- Public npm registry lockfile

Bu çalışma ortamında Electron dağıtım binary'sinin GitHub üzerinden indirilmesi DNS/ağ kısıtı nedeniyle tamamlanamadı. Windows installer ve portable artifact smoke testi, Windows geliştirme ortamında `npm run release:win` komutuyla yapılmalıdır.
