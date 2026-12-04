# Supabase для SproutCards: що зробити власнику

> **Стан (2026-12-03):** зроблено. Проєкт `rueyzasjykvknhmzfkko` (Франкфурт) створив власник; SQL-міграцію,
> адреси входу й перевірку прав (без входу — відмова 401) виконав Claude у браузері власника. Адреса й
> publishable key — у `.env`. Інструкція лишається на випадок нового проєкту.

Supabase — це готовий сервіс із базою PostgreSQL і входом користувачів (реєстрація, підтвердження пошти,
«забув пароль», вхід через Google). Наш застосунок і далі працює на пристрої без інтернету; Supabase
потрібен лише, щоб акаунт бачив ті самі колоди й прогрес на телефоні та ноутбуці.

Усе нижче робиш ти: я не створюю акаунтів і не вводжу паролів. Займе приблизно 10 хвилин.

## 1. Акаунт і проєкт

1. Відкрий <https://supabase.com> → **Start your project** → зареєструйся (найпростіше через GitHub).
1. Спершу Supabase попросить створити **організацію**: назва будь-яка, план **Free**, необов'язкові
   питання можна пропустити → **Create organization**.
2. **New project**:
   - Name: `sproutcards`
   - Database Password: натисни **Generate a password** і збережи його у своєму менеджері паролів.
     Мені цей пароль не потрібен, нікому його не надсилай.
   - Region: **Central EU (Frankfurt)** (найближче до України).
   - Plan: Free.
   - Data access: **Enable Data API** — так; **Grant API access to new tables automatically** — не
     обов'язково (наш SQL сам дає доступ лише до своєї таблиці); **Enable RLS on new tables
     automatically** — так.
3. Зачекай 1–2 хвилини, поки проєкт створюється.

## 2. Таблиця бази

1. Ліворуч **SQL Editor** → **New query**.
2. Відкрий у проєкті файл `supabase/migrations/20261203000000_sync.sql`, скопіюй увесь текст і встав.
3. **Run**. Має бути «Success. No rows returned».

Що це створює: одну таблицю `sync_records`, де лежать записи кожного користувача (колоди, картки,
прогрес, відповіді, налаштування). Правила доступу (RLS): кожен бачить і змінює лише свої записи;
без входу не видно нічого. Плюс функцію «видалити мій акаунт».

### Спільні колоди (друга міграція)

Так само виконай `supabase/migrations/20261204000000_community.sql` (таблиці спільноти, правила доступу,
індекси). **Стан (2026-12-04):** виконав Claude у браузері власника й перевірив правила тестом, що
відкотився.

## 3. Вхід (пошта)

1. Ліворуч **Authentication** → **Sign In / Providers** → **Email**: увімкнено, **Confirm email** —
   увімкнено (людина підтверджує пошту листом).
2. **Authentication** → **URL Configuration**:
   - Site URL: `https://orestmega.github.io/SproutCards/`
   - Redirect URLs → **Add URL**: `https://orestmega.github.io/SproutCards/**` і
     `http://localhost:5173/**` (для перевірки на комп'ютері).
3. Google-вхід можна додати пізніше (потрібен окремий ключ у Google Cloud).

## 4. Дві речі, які треба передати мені

**Project Settings** (шестерня внизу ліворуч):

1. **Project URL** — вигляду `https://abcdefgh.supabase.co` (розділ **Data API** або кнопка **Connect**
   угорі).
2. **Publishable key** — розділ **API Keys**, ключ починається з `sb_publishable_…` (у старих проєктах
   він зветься **anon public**, довгий рядок `eyJ…`).

Ці два значення публічні за задумом Supabase: вони однаково потрапляють у код сайту, а захищають дані
правила доступу з кроку 2. Їх можна просто надіслати в чат.

**Ніколи не надсилай** ключ **secret** / **service_role**: він обходить усі правила доступу.

## Що варто знати

- Безкоштовний проєкт «засинає», якщо тиждень ніхто ним не користувався. Його відновлює кнопка
  **Restore** у панелі Supabase; дані не губляться.
- Вбудована пошта Supabase надсилає лише кілька листів на годину (підтвердження, скидання пароля). Для
  пет-проєкту цього досить; для багатьох користувачів підключають свою пошту (SMTP).
- Дані користувачів зберігаються в Supabase (Франкфурт). Застосунок покаже сторінку «Приватність» і
  кнопку «Видалити акаунт і всі дані».

## 5. Вхід через Google і GitHub (кнопки з'являться самі)

Застосунок сам питає Supabase, які способи входу ввімкнені, і показує для них кнопки «Продовжити з
Google» / «Продовжити з GitHub». Ключі для них створюєш ти: це твої акаунти Google і GitHub, а «Client
secret» — секрет, його не надсилай у чат, вставляй одразу в Supabase.

Адреса повернення для обох (однакова): `https://rueyzasjykvknhmzfkko.supabase.co/auth/v1/callback`

### Google

1. <https://console.cloud.google.com> → угорі вибір проєкту → **New Project** → назва `SproutCards` → Create.
2. **APIs & Services → OAuth consent screen** (або **Google Auth Platform → Branding**): тип **External**,
   назва застосунку `SproutCards`, пошта підтримки — твоя, пошта розробника — твоя → Save.
   У **Audience** натисни **Publish app** (інакше ввійти зможуть лише додані тестові користувачі).
3. **APIs & Services → Credentials → Create credentials → OAuth client ID**:
   - Application type: **Web application**, назва `SproutCards web`;
   - **Authorized JavaScript origins:** `https://orestmega.github.io`;
   - **Authorized redirect URIs:** адреса повернення вище → **Create**.
4. Скопіюй **Client ID** і **Client secret**.
5. Supabase → **Authentication → Sign In / Providers → Google** → увімкни, встав Client ID і Client
   secret → **Save**.

### GitHub

1. GitHub → аватар → **Settings → Developer settings → OAuth Apps → New OAuth App**:
   - Application name: `SproutCards`;
   - Homepage URL: `https://orestmega.github.io/SproutCards/`;
   - Authorization callback URL: адреса повернення вище → **Register application**.
2. **Generate a new client secret**, скопіюй **Client ID** і секрет.
3. Supabase → **Authentication → Sign In / Providers → GitHub** → увімкни, встав обидва → **Save**.

Після **Save** онови сторінку входу — кнопка з'явиться. У телефонному Android-додатку цих кнопок немає
(сторінка Google/GitHub відкрилася б у браузері телефона й не повернулася б у додаток): там вхід поштою.
