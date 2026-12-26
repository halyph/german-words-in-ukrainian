// Everything the page says, in its three languages. The tests check that no language misses a text.
export const texts = {
  en: {
    title: "German words in Ukrainian",
    intro: (n, sure) => `${n} Ukrainian words that are said to come from German. ${sure} are confirmed by a dictionary or a study. The others are marked, with the reason.`,
    search: "Search", hint: "дах, Dach or roof", topic: "Topic", allTopics: "All topics", show: "Show", all: "All words", confirmed: "Confirmed", unreliable: "Not reliable", differs: "Different meaning in German",
    count: (n) => (n === 1 ? "1 word" : `${n} words`), others: (n) => `${n} more in “All words”`, none: "No word matches. Try a shorter word, or choose all topics and all words.", more: "Show more",
    ukMeans: "Meaning", edit: "Edit this word on GitHub", words: "Words", sources: "Sources", download: "Download all words (CSV)", add: "Edit or add words on GitHub",
    sourcesIntro: "Each word names the sources that mention it. A word is confirmed only if a source marked reliable says it came from German.", reliable: "Reliable", weak: "Not enough on its own", usedBy: (n) => `Used for ${n} words`,
    language: "Language", failed: "The words could not be loaded. Check the connection and reload the page.",
    toBoard: "Board", toSign: "Town sign", fromGerman: "From German", toUkrainian: "To Ukrainian", inGerman: "German",
    reliability: "Reliability", confirmedOne: "Confirmed", unreliableOne: "Not reliable", close: "Close", license: "MIT license",
    privacy: "Privacy", privacyText: "This site sets no cookies. Cloudflare Web Analytics counts the visits: the page, the site you came from, the country, the browser and the kind of device. The page address contains your search, so the search may be sent too. The language and the look you choose are remembered by your browser. The site is hosted on GitHub Pages, and GitHub logs the IP addresses of visitors for security. Their privacy policies:", legend: "A yellow sign is a confirmed word. A grey sign with a question mark is not reliable.",
    board: "A word on the board", another: "Another word", arrived: ["", " arrived in Ukrainian as ", "."],
    german: "German", ukrainian: "Ukrainian", english: "English", origin: "How it came", note: "Note", means: "The German word means",
    types: { dictionary: "Dictionary", study: "Study", article: "Article", blog: "Blog" },
    reasons: { "other-origin": "The dictionary gives another origin", "related-word": "Related to the German word, but not borrowed", "older-loan": "Borrowed long before, from Gothic or early Germanic", "german-or-other": "From German or another language, the dictionary does not say which", "sources-disagree": "The sources disagree or are not sure", "weak-source": "Only popular articles or word lists say so" },
    and: " and ", through: "through", originally: "originally",
    origins: {},
  },
  uk: {
    title: "Німецькі слова в українській мові",
    intro: (n, sure) => `${n} українських слів, які вважають запозиченими з німецької. Підтверджено словником або дослідженням: ${sure}. Решту позначено, і вказано причину.`,
    search: "Пошук", hint: "дах, Dach або roof", topic: "Тема", allTopics: "Усі теми", show: "Показати", all: "Усі слова", confirmed: "Підтверджені", unreliable: "Ненадійні", differs: "Інше значення в німецькій",
    count: (n) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? "слово" : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? "слова" : "слів"}`, others: (n) => `Ще ${n} в «Усі слова»`, none: "Нічого не знайдено. Спробуйте коротше слово або виберіть усі теми й усі слова.", more: "Показати ще",
    ukMeans: "Значення", edit: "Редагувати це слово на GitHub", words: "Слова", sources: "Джерела", download: "Завантажити всі слова (CSV)", add: "Редагувати або додати слова на GitHub",
    sourcesIntro: "Для кожного слова вказано джерела, які його згадують. Слово підтверджене, лише якщо надійне джерело каже, що воно прийшло з німецької.", reliable: "Надійне", weak: "Саме по собі недостатнє", usedBy: (n) => `Кількість слів: ${n}`,
    language: "Мова", failed: "Не вдалося завантажити слова. Перевірте з'єднання й оновіть сторінку.",
    toBoard: "Табло", toSign: "Дорожній знак", fromGerman: "З німецької", toUkrainian: "В українську", inGerman: "Німецькою",
    reliability: "Надійність", confirmedOne: "Підтверджене", unreliableOne: "Ненадійне", close: "Закрити", license: "ліцензія MIT",
    privacy: "Приватність", privacyText: "Цей сайт не використовує файлів cookie. Відвідування рахує Cloudflare Web Analytics: сторінку, сайт, з якого ви прийшли, країну, браузер і тип пристрою. Адреса сторінки містить ваш пошуковий запит, тож він теж може надсилатися. Вибрані мову та вигляд запам'ятовує ваш браузер. Сайт розміщено на GitHub Pages, і GitHub з міркувань безпеки записує IP-адреси відвідувачів. Їхні політики приватності:", legend: "Жовтий знак – підтверджене слово. Сірий знак зі знаком питання – ненадійне.",
    board: "Слово на табло", another: "Інше слово", arrived: ["Німецьке ", " стало українським словом ", "."],
    german: "Німецька", ukrainian: "Українська", english: "Англійська", origin: "Шлях слова", note: "Примітка", means: "Німецьке слово означає",
    types: { dictionary: "Словник", study: "Дослідження", article: "Стаття", blog: "Блог" },
    reasons: { "other-origin": "Словник вказує інше походження", "related-word": "Споріднене з німецьким словом, але не запозичене", "older-loan": "Запозичене значно раніше, з готської або прагерманської", "german-or-other": "З німецької або іншої мови, словник не вказує, з якої саме", "sources-disagree": "Джерела розходяться або не певні", "weak-source": "Про це пишуть лише популярні статті чи списки слів" },
    and: " і ", through: "через", originally: "первісно",
    origins: { Polish: ["польську", "польське"], Russian: ["російську", "російське"], Czech: ["чеську", "чеське"], Slovak: ["словацьку", "словацьке"], Hungarian: ["угорську", "угорське"], French: ["французьку", "французьке"], Italian: ["італійську", "італійське"], Latin: ["латинську", "латинське"], Greek: ["грецьку", "грецьке"], Arabic: ["арабську", "арабське"], English: ["англійську", "англійське"], Dutch: ["голландську", "голландське"], Spanish: ["іспанську", "іспанське"], Turkic: ["тюркську", "тюркське"], Gothic: ["готську", "готське"], Persian: ["перську", "перське"], Slavic: ["слов'янську", "слов'янське"] },
  },
  de: {
    title: "Deutsche Wörter im Ukrainischen",
    intro: (n, sure) => `${n} ukrainische Wörter, die aus dem Deutschen stammen sollen. ${sure} sind durch ein Wörterbuch oder eine Studie bestätigt. Die übrigen sind markiert, mit dem Grund.`,
    search: "Suche", hint: "дах, Dach oder roof", topic: "Thema", allTopics: "Alle Themen", show: "Anzeigen", all: "Alle Wörter", confirmed: "Bestätigt", unreliable: "Nicht gesichert", differs: "Andere Bedeutung im Deutschen",
    count: (n) => (n === 1 ? "1 Wort" : `${n} Wörter`), others: (n) => `${n} ${n === 1 ? "weiteres" : "weitere"} in „Alle Wörter“`, none: "Kein Wort gefunden. Versuchen Sie ein kürzeres Wort oder wählen Sie alle Themen und alle Wörter.", more: "Mehr anzeigen",
    ukMeans: "Bedeutung", edit: "Dieses Wort auf GitHub bearbeiten", words: "Wörter", sources: "Quellen", download: "Alle Wörter herunterladen (CSV)", add: "Wörter auf GitHub bearbeiten oder ergänzen",
    sourcesIntro: "Bei jedem Wort stehen die Quellen, die es nennen. Ein Wort gilt nur dann als bestätigt, wenn eine verlässliche Quelle die deutsche Herkunft nennt.", reliable: "Verlässlich", weak: "Allein nicht ausreichend", usedBy: (n) => `Für ${n} Wörter verwendet`,
    language: "Sprache", failed: "Die Wörter konnten nicht geladen werden. Prüfen Sie die Verbindung und laden Sie die Seite neu.",
    toBoard: "Anzeigetafel", toSign: "Ortsschild", fromGerman: "Aus dem Deutschen", toUkrainian: "Ins Ukrainische", inGerman: "Deutsch",
    reliability: "Verlässlichkeit", confirmedOne: "Bestätigt", unreliableOne: "Nicht gesichert", close: "Schließen", license: "MIT-Lizenz",
    privacy: "Datenschutz", privacyText: "Diese Seite setzt keine Cookies. Cloudflare Web Analytics zählt die Besuche: die Seite, die Website, von der Sie kommen, das Land, den Browser und die Art des Geräts. Die Adresse der Seite enthält Ihre Suche, daher kann auch die Suche übertragen werden. Die gewählte Sprache und Ansicht merkt sich Ihr Browser. Die Seite liegt auf GitHub Pages, und GitHub protokolliert aus Sicherheitsgründen die IP-Adressen der Besucher. Die Datenschutzerklärungen der beiden:", legend: "Ein gelbes Schild ist ein bestätigtes Wort. Ein graues Schild mit Fragezeichen ist nicht gesichert.",
    board: "Ein Wort auf der Tafel", another: "Anderes Wort", arrived: ["", " kam ins Ukrainische als ", "."],
    german: "Deutsch", ukrainian: "Ukrainisch", english: "Englisch", origin: "Weg des Wortes", note: "Anmerkung", means: "Das deutsche Wort bedeutet",
    types: { dictionary: "Wörterbuch", study: "Studie", article: "Artikel", blog: "Blog" },
    reasons: { "other-origin": "Das Wörterbuch nennt eine andere Herkunft", "related-word": "Mit dem deutschen Wort verwandt, aber nicht entlehnt", "older-loan": "Viel früher entlehnt, aus dem Gotischen oder Urgermanischen", "german-or-other": "Aus dem Deutschen oder einer anderen Sprache, das Wörterbuch legt sich nicht fest", "sources-disagree": "Die Quellen widersprechen sich oder sind unsicher", "weak-source": "Nur populäre Artikel oder Wortlisten nennen es" },
    and: " und ", through: "über das", originally: "ursprünglich",
    origins: { Polish: ["Polnische", "polnisch"], Russian: ["Russische", "russisch"], Czech: ["Tschechische", "tschechisch"], Slovak: ["Slowakische", "slowakisch"], Hungarian: ["Ungarische", "ungarisch"], French: ["Französische", "französisch"], Italian: ["Italienische", "italienisch"], Latin: ["Lateinische", "lateinisch"], Greek: ["Griechische", "griechisch"], Arabic: ["Arabische", "arabisch"], English: ["Englische", "englisch"], Dutch: ["Niederländische", "niederländisch"], Spanish: ["Spanische", "spanisch"], Turkic: ["Türkische", "türkisch"], Gothic: ["Gotische", "gotisch"], Persian: ["Persische", "persisch"], Slavic: ["Slawische", "slawisch"] },
  },
};

/** "through Polish and Russian, originally Italian" */
export function routeText(language, { via = [], root } = {}) {
  const { and, through, originally, origins } = texts[language];
  const [after, before] = [0, 1].map((form) => (name) => origins[name]?.[form] ?? name);
  return [via.length && `${through} ${via.map(after).join(and)}`, root && `${originally} ${before(root)}`].filter(Boolean).join(", ");
}
