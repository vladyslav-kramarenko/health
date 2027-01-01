// Shared UI translations. Raw notes and measurements from the source are not translated.
const entries = `
Health · Динамика веса|Health · Weight trends|Health · Динаміка ваги
Health · Личные отчёты|Health · Personal reports|Health · Особисті звіти
Health — Дневник здоровья|Health — Health journal|Health — Щоденник здоров’я
· Health — Дневник здоровья|· Health — Health journal|· Health — Щоденник здоров’я
· Личный дневник|· Personal journal|· Особистий щоденник
· Обзор данных|· Overview|· Огляд даних
· Оценки:|· Estimates:|· Оцінки:
· Пропуски:|· Missing:|· Пропуски:
Личный отчёт|Personal report|Особистий звіт
Профили|Profiles|Профілі
Язык|Language|Мова
Мой дневник здоровья|My health journal|Мій щоденник здоров’я
Переключить тему|Change theme|Змінити тему
Включить светлую тему|Use light theme|Увімкнути світлу тему
Включить тёмную тему|Use dark theme|Увімкнути темну тему
Навигация по отчётам|Report navigation|Навігація звітами
Период отчёта|Report period|Період звіту
День|Day|День
Неделя|Week|Тиждень
Месяц|Month|Місяць
Год|Year|Рік
Всё|All|Усе
Вся история|Full history|Уся історія
Период|Range|Період
Произвольный период|Custom range|Довільний період
Произвольный диапазон дат|Custom date range|Довільний діапазон дат
Произвольный период, по умолчанию последние 30 дней|Custom range, last 30 days by default|Довільний період, типово останні 30 днів
30 дней|30 days|30 днів
14 дней|14 days|14 днів
7 дней|7 days|7 днів
3 дня|3 days|3 дні
5 дней|5 days|5 днів
Последние 30 дней|Last 30 days|Останні 30 днів
30 дней ↺|30 days ↺|30 днів ↺
Предыдущий период|Previous period|Попередній період
Следующий период|Next period|Наступний період
К дате|Jump to|До дати
Перейти к дате|Jump to date|Перейти до дати
Сегодня|Today|Сьогодні
сегодня|today|сьогодні
Сегодня · Данные дня|Today · Daily data|Сьогодні · Дані дня
Дневной отчёт|Daily report|Денний звіт
Эта неделя|This week|Цей тиждень
Этот месяц|This month|Цей місяць
Этот год|This year|Цей рік
С|From|З
По|To|До
Начало периода|Start date|Початок періоду
Конец периода|End date|Кінець періоду
Вернуться к последним 30 дням|Reset to last 30 days|Повернутися до останніх 30 днів
Дата начала должна быть не позже окончания.|Start date must be on or before end date.|Дата початку має бути не пізніше кінця.
Выбери даты не позднее сегодняшней.|Choose dates no later than today.|Обери дати не пізніше сьогоднішньої.
Укажи корректный диапазон (до 10 000 дней).|Choose a valid range (up to 10,000 days).|Вкажи коректний діапазон (до 10 000 днів).
Загрузка|Loading|Завантаження
Загрузка дневника…|Loading journal…|Завантаження щоденника…
Получаем актуальные записи.|Retrieving current records.|Отримуємо актуальні записи.
Данные недоступны|Data unavailable|Дані недоступні
Нет подключения|Connection unavailable|Немає з’єднання
Нет данных|No data|Немає даних
нет данных|no data|немає даних
Данные пока недоступны.|Data is not available yet.|Дані поки недоступні.
Данные пока не загружены|Data not loaded yet|Дані ще не завантажені
Записи пока недоступны|Records unavailable|Записи поки недоступні
Нет разрешения на просмотр этого профиля. Войдите под разрешённым аккаунтом.|You do not have access to this profile. Sign in with an authorized account.|Немає дозволу на перегляд цього профілю. Увійдіть із дозволеного облікового запису.
Доступ к таблице и Cloudflare Access ещё не настроены.|Google Sheets and Cloudflare Access have not been configured yet.|Доступ до таблиці та Cloudflare Access ще не налаштовано.
Не удалось получить данные из Google Sheets. Повторите попытку.|Could not retrieve data from Google Sheets. Try again.|Не вдалося отримати дані з Google Sheets. Повторіть спробу.
Можно посмотреть интерфейс на вымышленных данных.|You can preview the interface with sample data.|Можна переглянути інтерфейс на вигаданих даних.
Нет записей|No records|Немає записів
Таблица подключена, но доступные показатели пока отсутствуют.|The sheet is connected, but no metrics are available yet.|Таблицю підключено, але доступних показників поки немає.
Демо|Demo|Демо
Демонстрационные данные|Sample data|Демонстраційні дані
Демонстрационные данные ·|Sample data ·|Демонстраційні дані ·
Данные Google Sheets ·|Google Sheets data ·|Дані Google Sheets ·
Все значения на странице вымышлены и не относятся к вашему здоровью. Можно повторно подключиться к Google Sheets.|All values shown are fictional and do not describe your health. You can reconnect to Google Sheets.|Усі значення на сторінці вигадані й не стосуються вашого здоров’я. Можна повторно підключитися до Google Sheets.
Вымышленные данные · Демо|Fictional data · Demo|Вигадані дані · Демо
Повторить попытку|Try again|Повторити спробу
Повтори попытку подключения.|Try connecting again.|Повтори спробу підключення.
Посмотреть демо|View demo|Переглянути демо
Подключить данные|Connect data|Підключити дані
Данные дня|Daily data|Дані дня
Показатели выбранного дня|Selected day metrics|Показники обраного дня
Основные показатели дня|Key daily metrics|Основні показники дня
Записей на выбранную дату пока нет|No records for the selected date yet|Записів на обрану дату поки немає
На эту дату нет записей|No records for this date|На цю дату немає записів
Перейди на другую дату стрелками или через календарь.|Choose another date using the arrows or calendar.|Обери іншу дату стрілками або через календар.
Закрыт|Closed|Закрито
Записано|Recorded|Записано
Историческая оценка|Historical estimate|Історична оцінка
Оценка|Estimate|Оцінка
Предварительно|Preliminary|Попередньо
Вес|Weight|Вага
Белок|Protein|Білок
Жиры|Fat|Жири
Углеводы|Carbohydrates|Вуглеводи
Питание|Intake|Харчування
Расход|Expenditure|Витрати
Расход энергии|Energy expenditure|Витрати енергії
Баланс энергии|Energy balance|Енергетичний баланс
Шаги|Steps|Кроки
Сон|Sleep|Сон
Активная энергия|Active energy|Активна енергія
Активность|Activity|Активність
Неполный расход|Partial expenditure|Неповні витрати
Оценка сна|Sleep score|Оцінка сну
Пульс покоя|Resting heart rate|Пульс у спокої
Стресс|Stress|Стрес
Сауна|Sauna|Сауна
Велопоездки|Bike rides|Велопоїздки
Велосипед · дистанция|Cycling · distance|Велосипед · відстань
Велосипед · время|Cycling · time|Велосипед · час
Велосипед, км|Cycling, km|Велосипед, км
Велосипед, мин|Cycling, min|Велосипед, хв
кг|kg|кг
кг.|kg.|кг.
ккал|kcal|ккал
ккал/день|kcal/day|ккал/день
г|g|г
км|km|км
мс|ms|мс
уд/мин|bpm|уд/хв
ч|h|год
мин|min|хв
дн.|days|дн.
дней|days|днів
год|year|рік
года|years|роки
лет|years|років
мес.|mo.|міс.
календарный день|calendar day|календарний день
календарных дня|calendar days|календарні дні
календарных дней|calendar days|календарних днів
из|of|з
дней с данными из цели|days recorded out of goal|днів з даними із цілі
учтённых дней|days counted|врахованих днів
поездок|rides|поїздок
поездок с записью|recorded rides|записаних поїздок
На|As of|На
Итоги периода|Period totals|Підсумки періоду
Итог периода|Period summary|Підсумок періоду
Последний вес|Latest weight|Остання вага
Изменение веса|Weight change|Зміна ваги
Баланс периода|Period balance|Баланс періоду
Средний белок|Average protein|Середній білок
Средние шаги|Average steps|Середні кроки
Средний сон|Average sleep|Середній сон
Накопленный баланс|Cumulative balance|Накопичений баланс
Средний баланс|Average balance|Середній баланс
Предварительные / оценки|Preliminary / estimated|Попередні / оцінки
Недостаточно данных|Insufficient data|Недостатньо даних
Нет измерений|No measurements|Немає вимірювань
Нет измерений.|No measurements.|Немає вимірювань.
По измерениям периода|Based on period measurements|За вимірюваннями періоду
Без неполных записей|Excludes incomplete records|Без неповних записів
По доступным дням|Available days|За доступними днями
Фактический и расчётный вес|Actual and calculated weight|Фактична та розрахункова вага
Измерения и расчёт от начала дневника питания|Measurements and calculation since nutrition tracking began|Вимірювання та розрахунок від початку щоденника харчування
Фактический|Actual|Фактична
Расчётный ≈|Calculated ≈|Розрахункова ≈
Масштаб графика|Chart range|Масштаб графіка
Предыдущий отрезок графика|Previous chart interval|Попередній відрізок графіка
Следующий отрезок графика|Next chart interval|Наступний відрізок графіка
Выбранная дата|Selected date|Обрана дата
Фактический вес|Actual weight|Фактична вага
Расчётный вес ≈|Calculated weight ≈|Розрахункова вага ≈
Разница|Difference|Різниця
График веса|Weight chart|Графік ваги
Нет измерений за выбранный период|No measurements for the selected period|Немає вимірювань за обраний період
Нет измерений за выбранный отрезок|No measurements for the selected interval|Немає вимірювань за обраний відрізок
Дата на графике|Chart date|Дата на графіку
Расчётная линия — условная энергетическая иллюстрация, а не прогноз или измерение состава тела.|The calculated line is an energy-based illustration, not a prediction or body-composition measurement.|Розрахункова лінія — умовна енергетична ілюстрація, а не прогноз чи вимірювання складу тіла.
Исходное измерение:|Starting measurement:|Початкове вимірювання:
Расчёт недоступен: нет исходного измерения в периоде учёта питания.|Calculation unavailable: no starting measurement in the nutrition-tracking period.|Розрахунок недоступний: немає початкового вимірювання в періоді обліку харчування.
Учтено дней:|Days counted:|Враховано днів:
Расчётная линия — арифметическая иллюстрация, не прогноз и не цель.|The calculated line is an arithmetic illustration, not a prediction or a goal.|Розрахункова лінія — арифметична ілюстрація, не прогноз і не ціль.
Регулярность и велосипед|Consistency and cycling|Регулярність і велосипед
Мои отметки|My check-ins|Мої позначки
Маршрут недели|Weekly route|Маршрут тижня
Цель недели|Weekly goal|Ціль тижня
Цель отметок в неделю|Weekly check-in goal|Ціль позначок на тиждень
Дни с данными|Days with data|Дні з даними
Дней с данными|Days with data|Днів з даними
Отметки заполняются по мере поступления данных.|Check-ins appear as data becomes available.|Позначки з’являються в міру надходження даних.
Прогресс отметок|Check-in progress|Прогрес позначок
цели|of goal|цілі
Дни недели|Days of the week|Дні тижня
День с данными|Day with data|День з даними
день с наблюдениями|day with observations|день зі спостереженнями
Оценочная запись|Estimated record|Оцінковий запис
оценочная запись|estimated record|оцінковий запис
будущий день|future day|майбутній день
Нажми на день|Select a day|Обери день
Что записано за неделю|Weekly data coverage|Що записано за тиждень
Измерения|Measurements|Вимірювання
Восстановление|Recovery|Відновлення
Движение|Movement|Рух
Цель отметок достигнута. Отлично!|Check-in goal reached. Great!|Ціль позначок досягнуто. Чудово!
Каждая отметка — часть твоей истории.|Every check-in is part of your story.|Кожна позначка — частина твоєї історії.
Начни с любой доступной записи. Пропуски в порядке вещей.|Start with any available record. Gaps are okay.|Почни з будь-якого доступного запису. Пропуски — це нормально.
Пн|Mon|Пн
Вт|Tue|Вт
Ср|Wed|Ср
Чт|Thu|Чт
Пт|Fri|Пт
Сб|Sat|Сб
Вс|Sun|Нд
В движении|In motion|У русі
Велодневник|Cycling journal|Велощоденник
Выбранный период|Selected period|Обраний період
Километры|Kilometres|Кілометри
Время в пути|Time riding|Час у дорозі
Данные из тренировок.|From workout records.|Дані з тренувань.
К последней поездке →|Latest ride →|До останньої поїздки →
Дистанция:|Distance:|Відстань:
Время:|Time:|Час:
Ожидаем данные.|Waiting for data.|Очікуємо дані.
По записям тренировок.|From workout records.|За записами тренувань.
В этом периоде нет записанных велопоездок.|No recorded rides in this period.|У цьому періоді немає записаних велопоїздок.
В истории пока нет записанных велопоездок.|No bike rides recorded yet.|В історії поки немає записаних велопоїздок.
Питание и расход|Intake and expenditure|Харчування та витрати
Питание и расход энергии|Energy intake and expenditure|Харчування та витрати енергії
Ккал по дням|Daily kcal|Ккал за днями
Нет данных за период|No data for this period|Немає даних за період
Нет данных о питании или расходе|No intake or expenditure data|Немає даних про харчування чи витрати
По дням.|Daily.|За днями.
Средние по неделям / группам недель.|Averages by week or groups of weeks.|Середні за тижнями / групами тижнів.
Питание:|Intake:|Харчування:
дн. · Расход:|days · Expenditure:|дн. · Витрати:
дн. Уменьшенная непрозрачность обозначает оценочные данные.|days. Faded bars indicate estimates.|дн. Напівпрозорі стовпчики позначають оцінкові дані.
Пропуски не считаются нулём. Предварительные значения не входят в итог баланса.|Missing values are not treated as zero. Preliminary values are excluded from the balance total.|Пропуски не вважаються нулем. Попередні значення не входять до підсумку балансу.
Данные по дням|Daily records|Дані за днями
Нажмите на дату, чтобы посмотреть подробности|Select a date to view details|Натисніть на дату, щоб переглянути подробиці
≈ оценка · — нет данных|≈ estimate · — no data|≈ оцінка · — немає даних
Дата|Date|Дата
Вес, кг|Weight, kg|Вага, кг
Питание, ккал|Intake, kcal|Харчування, ккал
Расход, ккал|Expenditure, kcal|Витрати, ккал
Белок, г|Protein, g|Білок, г
Баланс, ккал|Balance, kcal|Баланс, ккал
Неполный расход, ккал|Partial expenditure, kcal|Неповні витрати, ккал
Неполный расход Apple, не входит в баланс|Partial Apple energy expenditure; excluded from balance|Неповні витрати Apple, не входять до балансу
(част.)|(partial)|(частк.)
Жиры, г|Fat, g|Жири, г
Углеводы, г|Carbs, g|Вуглеводи, г
HRV, мс|HRV, ms|HRV, мс
Тренировки, мин|Workouts, min|Тренування, хв
Сауна, мин|Sauna, min|Сауна, хв
Статус|Status|Статус
Нет записей за период.|No records in this period.|Немає записів за період.
Показано|Showing|Показано
Показать ещё|Show more|Показати ще
Как рассчитывается отчёт|How the report is calculated|Як розраховується звіт
Баланс = расход − питание. Историческая арифметическая траектория рассчитывается от первого измерения в периоде учёта питания, включая баланс его даты (условный коэффициент 7 700 ккал/кг). Более ранние измерения доступны в соответствующих календарных отчётах. Пропущенные и предварительные дни не заменяются нулями. В таблице отмечены оценки и неполные сведения. Это описание исторических данных, а не медицинская рекомендация.|Balance = expenditure − intake. The historical arithmetic trajectory starts at the first measurement during nutrition tracking and includes that day's balance (using an illustrative factor of 7,700 kcal/kg). Earlier measurements remain available in their calendar reports. Missing and preliminary days are not replaced with zeros. Estimates and incomplete records are marked. This describes historical data, not medical advice.|Баланс = витрати − харчування. Історична арифметична траєкторія розраховується від першого вимірювання в періоді обліку харчування, включно з балансом його дати (умовний коефіцієнт 7 700 ккал/кг). Раніші вимірювання доступні у відповідних календарних звітах. Пропущені та попередні дні не замінюються нулями. У таблиці позначено оцінки та неповні відомості. Це опис історичних даних, а не медична рекомендація.
Данные из Google Sheets · Только чтение|Google Sheets data · Read only|Дані з Google Sheets · Лише читання
Google Sheets · Только чтение|Google Sheets · Read only|Google Sheets · Лише читання
Google Sheets · Обновлено|Google Sheets · Updated|Google Sheets · Оновлено
Выбор профиля|Choose profile|Вибір профілю
Закрыть|Close|Закрити
Для исправления исходных данных используйте вашу Google-таблицу или ChatGPT.|To correct source data, use your Google Sheet or ChatGPT.|Для виправлення вихідних даних скористайтеся своєю Google-таблицею або ChatGPT.
В своём ритме.|At your own pace.|У своєму ритмі.
Личные дневники здоровья|Personal health journals|Особисті щоденники здоров’я
Вес, питание, движение и восстановление|Weight, nutrition, movement and recovery|Вага, харчування, рух і відновлення
Вес, активность и сон|Weight, activity and sleep|Вага, активність і сон
Apple Daily · непроверенный итог|Apple Daily · unverified total|Apple Daily · неперевірений підсумок
Garmin Daily · покой + активность|Garmin Daily · resting + active|Garmin Daily · спокій + активність
Арифметически из питания и сохранённого баланса|Derived from intake and recorded balance|Розраховано з харчування та збереженого балансу
Арифметически из сохранённого баланса|Derived from recorded balance|Розраховано зі збереженого балансу
Nutrition - Foods · сумма записей|Nutrition - Foods · sum of records|Nutrition - Foods · сума записів
RENPHO Daily · выбранное измерение|RENPHO Daily · selected measurement|RENPHO Daily · обране вимірювання
Sleep Nights · день пробуждения|Sleep Nights · wake date|Sleep Nights · день пробудження
Историческая запись Apple: полнота расхода не подтверждена. Не включена в дневной баланс.|Historical Apple record: expenditure completeness is unconfirmed. Excluded from daily balance.|Історичний запис Apple: повноту витрат не підтверджено. Не включено до денного балансу.
Белок: неполная детализация рациона.|Protein: incomplete food details.|Білок: неповна деталізація раціону.
Жиры: неполная детализация рациона.|Fat: incomplete food details.|Жири: неповна деталізація раціону.
Углеводы: неполная детализация рациона.|Carbohydrates: incomplete food details.|Вуглеводи: неповна деталізація раціону.
Записанный баланс отличается от расхода минус питание.|Recorded balance differs from expenditure minus intake.|Записаний баланс відрізняється від витрат мінус харчування.
Страница не найдена|Page not found|Сторінку не знайдено
Вернуться на главную|Return home|Повернутися на головну
Все тренировки|All workouts|Усі тренування
Бег|Running|Біг
Беговая дорожка|Treadmill|Бігова доріжка
Эллипс|Elliptical|Еліптичний тренажер
Велосипед|Cycling|Велосипед
Ходьба|Walking|Ходьба
Походы|Hiking|Походи
Плавание|Swimming|Плавання
Силовые|Strength|Силові
Гребля|Rowing|Веслування
Пилатес|Pilates|Пілатес
Йога|Yoga|Йога
Дыхательные практики|Breathwork|Дихальні практики
Другие активности|Other activities|Інші активності
Тренировки дня|Workouts of the day|Тренування дня
Регулярность и тренировки|Consistency and workouts|Регулярність і тренування
Тренировка|Workout|Тренування
Дневник тренировок|Workout journal|Щоденник тренувань
Виды тренировок|Workout types|Види тренувань
тренировок с записью|recorded workouts|записаних тренувань
Дней с тренировками|Days with workouts|Днів із тренуваннями
Время тренировок|Workout time|Час тренувань
К последней тренировке →|Latest workout →|До останнього тренування →
Данные тренировки|Workout details|Дані тренування
Открыть отчёт дня|Open daily report|Відкрити звіт дня
тренировок|workouts|тренувань
В выбранном периоде нет тренировок этого вида.|No workouts of this type in the selected period.|У вибраному періоді немає тренувань цього виду.
В истории пока нет записей этого вида.|No workouts of this type recorded yet.|В історії поки немає записів цього виду.
Последняя поездка в истории →|Latest ride in history →|Остання поїздка в історії →
Последняя тренировка в истории →|Latest workout in history →|Останнє тренування в історії →
Длительность|Duration|Тривалість
Дистанция|Distance|Відстань
Средний пульс|Average heart rate|Середній пульс
Максимальный пульс|Max heart rate|Максимальний пульс
Набор высоты|Elevation gain|Набір висоти
м|m|м
Расход за тренировку|Workout energy|Витрати за тренування
В помещении|Indoors|У приміщенні
Да|Yes|Так
Нет|No|Ні
Дополнительные показатели не записаны.|No additional metrics recorded.|Додаткові показники не записані.
Источник:|Source:|Джерело:
Дневная сводка: исходные подробности отдельной тренировки недоступны.|Daily summary: individual workout details are unavailable.|Денний підсумок: подробиці окремого тренування недоступні.
Баланс|Balance|Баланс
Баланс = расход − питание: + дефицит, − профицит.|Balance = expenditure − intake: + deficit, − surplus.|Баланс = витрати − споживання: + дефіцит, − профіцит.
Баланс = расход − питание: + дефицит, − профицит. Предварительные дни исключены.|Balance = expenditure − intake: + deficit, − surplus. Preliminary days excluded.|Баланс = витрати − споживання: + дефіцит, − профіцит. Попередні дні виключено.
Баланс = расход − питание: + дефицит, − профицит. Пропуски не равны нулю. Предварительные значения исключены из баланса.|Balance = expenditure − intake: + deficit, − surplus. Missing values are not zero. Preliminary records are excluded from balance.|Баланс = витрати − споживання: + дефіцит, − профіцит. Пропуски не дорівнюють нулю. Попередні значення виключено з балансу.
Выберите день, чтобы открыть отчёт|Select a day to open its report|Виберіть день, щоб відкрити звіт
Граммы по дням|Grams by day|Грами за днями
Группировка графика|Chart grouping|Групування графіка
Даты ▴|Dates ▴|Дати ▴
Даты ▾|Dates ▾|Дати ▾
Дефицит|Deficit|Дефіцит
Профицит|Surplus|Профіцит
Нулевой баланс|Zero balance|Нульовий баланс
Динамика веса|Weight trend|Динаміка ваги
Динамика восстановления|Recovery trends|Динаміка відновлення
Динамика скорости|Speed trend|Динаміка швидкості
Динамика темпа|Pace trend|Динаміка темпу
Длительность тренировок|Workout duration|Тривалість тренувань
Дни без записанных тренировок|Days without logged workouts|Дні без записаних тренувань
Из дней с данными:|Of days with records:|Із днів із даними:
Изменение:|Change:|Зміна:
Измерения и сглаженный тренд|Measurements and smoothed trend|Вимірювання та згладжений тренд
Календарь активности|Activity calendar|Календар активності
По дням|Daily|За днями
По неделям|Weekly|За тижнями
Подсвечен выбранный период.|Selected period is highlighted.|Вибраний період підсвічено.
Показатель восстановления|Recovery metric|Показник відновлення
Показатель питания|Nutrition metric|Показник харчування
Показатель пока не записан в источнике.|This metric has not been recorded in the source.|Показник поки не записаний у джерелі.
Потребление белка|Protein intake|Споживання білка
Предв.|Prelim.|Попер.
Предыдущие 30 дней:|Previous 30 days:|Попередні 30 днів:
Предыдущий месяц|Previous month|Попередній місяць
Следующий месяц|Next month|Наступний місяць
Предыдущий интервал такой же длительности. Сравниваются только записанные значения; ± не означает успех или неудачу.|Previous interval is the same length. Recorded values only; ± does not indicate success or failure.|Попередній інтервал такої ж тривалості. Порівнюються лише записані значення; ± не означає успіх чи невдачу.
Разница с расчётом|Difference from estimate|Різниця з розрахунком
Ранее:|Previous:|Раніше:
Распределение тренировок|Workout breakdown|Розподіл тренувань
Расчётная линия|Calculated line|Розрахункова лінія
Ритм недели|Weekly rhythm|Ритм тижня
Сравнение периодов|Period comparison|Порівняння періодів
Среднее за 7 дней|7-day average|Середнє за 7 днів
Среднее за 7 дней: не менее двух фактических измерений; пропуски не заменяются.|7-day average: at least two actual measurements; gaps are not filled.|Середнє за 7 днів: щонайменше два фактичні вимірювання; пропуски не заповнюються.
Средние г/день|Average g/day|Середні г/день
Средние ккал/день|Average kcal/day|Середні ккал/день
Средний вес|Average weight|Середня вага
Средний темп|Average pace|Середній темп
Средняя скорость|Average speed|Середня швидкість
Только записанные показатели. Отсутствие записи о тренировке не подтверждает день отдыха. Сравнение с личной историей, не медицинская оценка.|Recorded metrics only. No logged workout does not confirm a rest day. Compared with personal history, not a medical assessment.|Лише записані показники. Відсутність запису про тренування не підтверджує день відпочинку. Порівняння з особистою історією, не медична оцінка.
Точки под графиком — дни с записанными тренировками. Нажмите на график для просмотра значения.|Dots below the chart mark days with logged workouts. Tap the chart to inspect a value.|Точки під графіком — дні із записаними тренуваннями. Натисніть на графік для перегляду значення.
Тренировки|Workouts|Тренування
Уменьшенная непрозрачность обозначает оценочные данные.|Fainter bars indicate estimated data.|Менша непрозорість позначає оцінкові дані.
Энергетический баланс|Energy balance|Енергетичний баланс
дней с данными|days with records|днів із даними
дней с записанными тренировками|days with logged workouts|днів із записаними тренуваннями
измерений за 7 календарных дней|measurements over 7 calendar days|вимірювань за 7 календарних днів
км/ч|km/h|км/год
мин/км|min/km|хв/км
тренировок с длительностью|workouts with duration|тренувань із тривалістю
Для длинного периода доступна недельная группировка.|Weekly grouping is used for long periods.|Для довгого періоду доступне тижневе групування.
Без записи тренировки|No workout logged|Без запису тренування
Записей:|Records:|Записів:
ранее|previously|раніше
Сравнение с:|Compared with:|Порівняння з:
Для всей истории предыдущий период недоступен.|No previous period for all-history view.|Для всієї історії попередній період недоступний.
Разделы отчёта|Report sections|Розділи звіту
Обзор|Overview|Огляд
Сравнение|Comparison|Порівняння
История|History|Історія
Календарь|Calendar|Календар
Эффекты вкл.|Motion on|Ефекти увімк.
Эффекты выкл.|Motion off|Ефекти вимк.
Эффекты отключены настройкой системы|Motion disabled by system preference|Ефекти вимкнено налаштуванням системи
Отключить визуальные эффекты|Turn off visual effects|Вимкнути візуальні ефекти
Включить визуальные эффекты|Turn on visual effects|Увімкнути візуальні ефекти
Динамика за период|Trend for selected period|Динаміка за період
Показать динамику:|Show trend:|Показати динаміку:
`.trim().split('\n').map(line=>line.split('|'));
const catalog=new Map(entries.map(([ru,en,uk])=>[ru,{en,uk}]));
export const languages=['ru','en','uk'];
let language='ru';
try{const saved=localStorage.getItem('health-ui-language');if(languages.includes(saved))language=saved}catch{}
export const getLanguage=()=>language;
export const locale=()=>({ru:'ru-RU',en:'en-CA',uk:'uk-UA'})[language];
export function tr(value,lang=language){
 if(typeof value!=='string'||lang==='ru'||!value)return value;
 const key=value.trim(),translated=catalog.get(key)?.[lang];if(!translated)return value;
 const first=value.indexOf(key);return value.slice(0,first)+translated+value.slice(first+key.length);
}
let captured=false,staticTexts=[],staticAttrs=[];
function captureStatic(){
 if(captured||typeof document==='undefined')return;captured=true;
 const walk=document.createTreeWalker(document.documentElement,NodeFilter.SHOW_TEXT);
 for(let n=walk.nextNode();n;n=walk.nextNode()){
  const source=n.nodeValue;if(/[А-Яа-яЁё]/.test(source)&&!['SCRIPT','STYLE'].includes(n.parentElement?.tagName))staticTexts.push([n,source]);
 }
 for(const e of document.querySelectorAll('[aria-label],[title],[placeholder],[alt]')){
  for(const k of ['aria-label','title','placeholder','alt']){const v=e.getAttribute(k);if(v&&/[А-Яа-яЁё]/.test(v))staticAttrs.push([e,k,v])}
 }
}
export function localizeStatic(){
 captureStatic();if(typeof document==='undefined')return;
 document.documentElement.lang=language;
 for(const [node,src] of staticTexts)if(node.isConnected)node.nodeValue=tr(src);
 for(const [el,key,src] of staticAttrs)if(el.isConnected)el.setAttribute(key,tr(src));
 const select=document.getElementById('languageSelect');if(select)select.value=language;
}
export function bindLanguage(onChange=()=>{}){
 localizeStatic();
 const select=document.getElementById('languageSelect');
 if(select)select.onchange=()=>{if(!languages.includes(select.value))return;language=select.value;try{localStorage.setItem('health-ui-language',language)}catch{}localizeStatic();onChange()};
}
