# Rail Rush

Текущая версия — собственный прототип бесконечного раннера для Android, а не идентичная копия Subway Surfers. Графика, персонажи, механики и уровни оригинала не воспроизведены 1:1.

## APK через GitHub Actions

После отправки изменений в GitHub откройте вкладку **Actions → Build Android APK**. Сборка запускается автоматически при push и pull request, а также вручную через **Run workflow**. После успешной сборки скачайте артефакт **rail-rush-debug-apk** и распакуйте `app-debug.apk`. Для установки может потребоваться разрешить установку из неизвестных источников. Это отладочный APK, не подписанный ключом для публикации в Google Play.

## Локальная сборка

Нужны Node.js 22, JDK 21 и Android SDK (API 35). Укажите `ANDROID_HOME`, затем выполните:

```sh
npm ci
npm run build
npx cap sync android
cd android
./gradlew assembleDebug
```

Результат: `android/app/build/outputs/apk/debug/app-debug.apk`. Минимальная версия Android — 6.0 (API 23). Для браузерной разработки: `npm run dev`.
