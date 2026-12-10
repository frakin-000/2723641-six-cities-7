# Как работать над проектом

## Окружение

Проект запускается на Node.js 24.x. Требования указаны в engines файла package.json.
Для локальной MongoDB используются Docker и Docker Compose. Интеграция с фронтендом в это задание не входит.

## Переменные окружения

Создайте .env в корне проекта на основе .env.example. Файл .env исключён из Git.

PORT=4000 — порт HTTP-сервера.

DB_HOST=127.0.0.1 — адрес БД в схеме конфигурации; фактическое подключение использует DB_URI.

DB_URI=mongodb://example-user:example-password@127.0.0.1:27017/six-cities?authSource=admin — строка подключения MongoDB.

SALT=replace-this-value — дополнительное значение для хеширования паролей; замените пример.

UPLOAD_DIRECTORY=upload — каталог пользовательских файлов относительно рабочей директории запуска.
Файлы доступны через /static; каталог upload исключён из Git.

JWT_SECRET=example-only-replace-with-random-secret — секрет подписи JWT, минимум 32 байта; замените пример.

MONGO_INITDB_ROOT_USERNAME=example-user — имя администратора MongoDB для Docker Compose; замените пример.

MONGO_INITDB_ROOT_PASSWORD=example-password — пароль администратора MongoDB для Docker Compose; замените пример.

MONGO_EXPRESS_DB_URI=mongodb://example-user:example-password@db:27017/?authSource=admin — подключение Mongo Express к MongoDB внутри Docker.

Реквизиты MongoDB в DB_URI и MONGO_EXPRESS_DB_URI должны совпадать с переменными MONGO_INITDB_ROOT_USERNAME и MONGO_INITDB_ROOT_PASSWORD.
Специальные символы имени и пароля в URI кодируются через encodeURIComponent.
Переменные MONGO_INITDB_ROOT_USERNAME и MONGO_INITDB_ROOT_PASSWORD применяются только при создании пустой базы.
При существующем Docker-томе укажите действующие реквизиты базы.

Генерация случайного значения для секрета:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Используйте разные значения для SALT и JWT_SECRET. После изменения SALT ранее созданные пароли не пройдут проверку.
После изменения JWT_SECRET ранее выпущенные токены перестанут проходить проверку подписи.

## Запуск проекта

Все команды выполняются из корня проекта.

```bash
npm install
docker compose up -d
docker compose ps
npm run start:pretty
```

До запуска сервера заполните .env и дождитесь готовности MongoDB.
При PORT=4000 API доступен по адресу http://localhost:4000.
OpenAPI находится в specification/specification.yml, примеры запросов — в requests.http.

## Авторизация и доступ

POST /users регистрирует анонимного клиента.
POST /users/login принимает email и password и возвращает { "token": "<JWT>" }.
Пароли сохраняются как хеши scrypt со случайной солью для каждого пользователя.
Старые пользователи с открытым паролем требуют миграции; для локальной проверки создайте новых пользователей.

В запросах передавайте Authorization: Bearer <JWT>. Токен действует один час.
ID автора предложения и комментария сервер определяет из токена; поле author в теле не принимается.

Публичные ресурсы:

- GET /offers — краткий список, по умолчанию 60; limit позволяет запросить больше;
- GET /offers/:offerId — подробная карточка с безопасными сведениями об авторе;
- GET /offers/premium/:city — не более трёх новых премиальных предложений;
- GET /offers/:offerId/comments — не более 50 последних комментариев.

Закрытые ресурсы:

- POST /offers — создание предложения;
- PUT /offers/:offerId — изменение своего предложения, включая дату публикации;
- DELETE /offers/:offerId — удаление своего предложения вместе с комментариями;
- POST /offers/:offerId/comments — добавление комментария;
- GET /offers/favorites — все избранные предложения текущего пользователя;
- POST /offers/:offerId/favorite/:status — 1 добавляет, 0 удаляет из своего избранного;
- POST /users/avatar — один файл JPG/PNG в поле avatar, не более 2 МиБ;
- GET /users/status — текущий пользователь без пароля;
- DELETE /users/logout — отзыв текущего JWT, ответ 204.

После выхода повторное использование того же JWT возвращает 401, в том числе на публичных ресурсах.
Другие JWT пользователя продолжают работать.
Отозванные jti хранятся в MongoDB до окончания срока JWT, поэтому перезапуск сервера не восстанавливает сеанс.
Просроченные записи удаляются TTL-индексом. При развёртывании индексы MongoDB должны быть созданы.
После перехода на JWT с jti необходимо войти заново.

isFavorite вычисляется для текущего пользователя; для анонима всегда false.
Списки не включают описание, фотографии, автора и другие подробные поля карточки.
Аватар по умолчанию — /assets/avatar-max.jpg.
Рейтинг до первого комментария равен 1, затем равен среднему рейтингу комментариев с одним знаком после запятой.

CORS зарегистрирован глобально. Проверки авторизации выполняются независимо от CORS.

## Сценарии

- npm start — сборка и запуск API.
- npm run start:pretty — сборка и запуск с форматированием Pino-логов.
- npm run cli -- --help — сборка и запуск CLI.
- npm run build — очистка dist и компиляция.
- npm run compile — компиляция TypeScript.
- npm run clean — удаление dist.
- npm run lint — ESLint для src.
- npm run ts -- src/<module>.ts [arguments] — компиляция проекта и запуск соответствующего модуля из dist с передачей аргументов.
- npm run mock:server — JSON Server на http://localhost:3123/data.

## CLI

```bash
npm run cli -- --help
npm run cli -- --version
npm run cli -- --generate 10 ./tmp/offers.tsv http://localhost:3123/data
npm run cli -- --import ./tmp/offers.tsv
```

Без аргументов выводится справка.
Генерация и импорт используют потоки. Строка подключения при импорте берётся из DB_URI.
Невалидная строка прерывает импорт с ненулевым кодом; уже импортированные строки сохраняются.
Устаревшие поля рейтинга и общего избранного TSV не управляют вычисляемыми полями API.

## Проверки

```bash
npx tsc --noEmit
npm run lint
```

Проверка CORS:

```bash
curl -i -X OPTIONS http://localhost:4000/offers -H "Origin: http://localhost:5173" -H "Access-Control-Request-Method: POST" -H "Access-Control-Request-Headers: Authorization,Content-Type"
```

## Структура

src содержит исходники API и CLI, specification — OpenAPI, mocks — заготовки генератора.
markup содержит предоставленную разметку и изображения; фронтенд в сервис не интегрирован.
