# webdev-pr9-nestjs-auth

Практична робота №9 — «Реалізація автентифікації та рольової авторизації».

Варіант 1 — Електроніка та гаджети.

Виконала: Бецанич Тетяна.

## Мета роботи

Навчитися безпечно хешувати паролі за допомогою `bcrypt`, видавати JWT, захищати маршрути через `@nestjs/passport` і `passport-jwt`, створювати власні декоратори (`@CurrentUser()`, `@Public()`, `@Roles()`), будувати рольовий доступ (RBAC) та керувати сесією через refresh-токен у `HttpOnly` cookie.

## Структура проєкту

```
store-auth/
├── docker-compose.yml
├── requests.http
├── package.json
└── src/
    ├── main.ts
    ├── app.module.ts
    ├── database/
    │   ├── data-source.ts
    │   └── migrations/
    ├── common/
    │   ├── decorators/
    │   │   ├── current-user.decorator.ts
    │   │   ├── public.decorator.ts
    │   │   └── roles.decorator.ts
    │   └── guards/roles.guard.ts
    ├── users/
    │   ├── entities/user.entity.ts
    │   ├── role.enum.ts
    │   ├── users.service.ts
    │   └── users.module.ts
    ├── auth/
    │   ├── dto/
    │   ├── auth.controller.ts
    │   ├── auth.service.ts
    │   ├── auth.module.ts
    │   ├── jwt.strategy.ts
    │   └── jwt-auth.guard.ts
    ├── brands/
    └── gadgets/
```

## Що реалізовано

- Рівень 1: сутність `UserEntity` (id, email, passwordHash, role, hashedRefreshToken, createdAt, updatedAt) з enum `Role` (`ADMIN`, `STORE_MANAGER`, `CUSTOMER`), міграція `AddUsers`, `POST /auth/register` (валідація, перевірка унікальності email, `bcrypt.hash`), `POST /auth/login` (`bcrypt.compare`, JWT), `JwtStrategy`, `GET /auth/me` без поля `passwordHash`.
- Рівень 2: декоратори `@CurrentUser()`, `@Public()` і `@Roles()`, глобальний `JwtAuthGuard` та `RolesGuard` через `APP_GUARD`. Перегляд товарів і брендів публічний, створення, редагування й видалення доступні лише ролям `STORE_MANAGER` та `ADMIN`, інакше відповідь 403.
- Рівень 3: `cookie-parser` у `main.ts`, пара токенів (access 15 хв, refresh 7 днів з окремим секретом), хеш refresh-токена в базі, `Set-Cookie` з `httpOnly`, `sameSite: 'strict'`, `path: '/auth'`, `POST /auth/refresh` із ротацією токенів та `POST /auth/logout`, який очищає хеш у базі й cookie.

## Вимоги

- Node.js 18+
- NPM
- Docker Desktop

У `docker-compose.yml` контейнер доступний на порту 5433, бо порт 5432 на комп'ютері вже зайнятий локальним PostgreSQL.

## Запуск

```
docker compose up -d
npm install
npm run migration:run
npm run start:dev
```

Секрети беруться зі змінних `JWT_ACCESS_SECRET` і `JWT_REFRESH_SECRET`, а якщо їх не задано, використовуються значення за замовчуванням. Запити для перевірки знаходяться у файлі `requests.http`.

Щоб отримати менеджера, після реєстрації користувачу виставляється роль у базі:

```
docker exec -it nest_store_db psql -U nest_user -d store_db -c "UPDATE users SET role='STORE_MANAGER' WHERE email='manager@example.com';"
```

## Результат

### Міграція AddUsers і таблиця users

![migration](screenshots/01-migration-users.png)

### Запуск застосунку

![start](screenshots/02-start.png)

### Реєстрація користувача

![register](screenshots/03-register.png)

### Помилка валідації (короткий пароль)

![validation](screenshots/04-validation.png)

### Повторна реєстрація (409 Conflict)

![conflict](screenshots/05-conflict.png)

### Логін з неправильним паролем (401)

![bad-login](screenshots/06-bad-login.png)

### Логін: accessToken і Set-Cookie з refreshToken

![login](screenshots/07-login-cookie.png)

### Профіль без токена (401)

![me-401](screenshots/08-me-401.png)

### Профіль з токеном

![me](screenshots/09-me.png)

### Публічний перегляд товарів без токена

![public](screenshots/10-public.png)

### Покупець створює товар (403 Forbidden)

![forbidden](screenshots/11-forbidden.png)

### Реєстрація менеджера

![manager-register](screenshots/12-manager-register.png)

### Призначення ролі STORE_MANAGER

![set-manager](screenshots/12a-set-manager.png)

### Логін менеджера

![manager-login](screenshots/13-login-manager.png)

### Менеджер створює товар (201)

![manager-create](screenshots/14-manager-create.png)

### Покупець видаляє товар (403)

![customer-delete](screenshots/15-customer-delete.png)

### Менеджер видаляє товар (204)

![manager-delete](screenshots/16-manager-delete.png)

### Оновлення сесії через cookie

![refresh](screenshots/17-refresh.png)

### Вихід із системи

![logout](screenshots/18-logout.png)

### Оновлення після виходу (401)

![refresh-401](screenshots/19-refresh-401.png)
