# Публикация на GitHub Pages

## Загрузка через браузер

1. Распакуйте ZIP. Откройте папку, в которой находятся index.html и reveal.js.
2. Создайте пустой репозиторий на GitHub или откройте нужный репозиторий.
3. На вкладке Code выберите Add file → Upload files.
4. Перетащите файлы из папки игры. Через веб-интерфейс за раз можно
   загрузить до 100 файлов. Загрузите файлы из корня первой группой,
   затем перетащите папки assets, sfx, spectacle_assets, tests и tools
   по одной. Сохраняйте имена папок и структуру.
5. Нажмите Commit changes после каждой загрузки. В корне репозитория
   должны находиться index.html, reveal.js и папки assets и sfx.
   При наличии загрузите также скрытый файл .nojekyll из корня сборки.
6. Откройте Settings → Pages. В разделе Build and deployment выберите
   Deploy from a branch, ветку main и папку /(root), затем Save.
7. После публикации откройте адрес, показанный на странице Pages.

ZIP распаковывается на вашем компьютере. В репозиторий загружается
его содержимое. Для проверки анимации отдельно откройте token-preview.html
на опубликованном сайте.

## Локальный запуск

В папке с index.html выполните
  python -m http.server 8000
и откройте http://localhost:8000. На Windows можно использовать
  py -m http.server 8000

## Жетон

Анимация создаётся в reveal.js как SVG. Она работает поверх продолжающейся
игры, а сундук предварительно светится и приподнимается. Звук берётся
из sfx/reveal.mp3 целиком. Для замены звука достаточно заменить этот файл.

Документация GitHub
https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository
https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
