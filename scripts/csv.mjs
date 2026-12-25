// The download with all words. It opens in Excel, Numbers and Google Sheets.
const HEAD = ["Topic", "Ukrainian word", "Standard Ukrainian", "Ukrainian word in English", "Ukrainian word in German", "German word", "German word in English", "German word in Ukrainian", "Meanings differ", "Reliability", "Reason", "Came through", "Oldest known origin", "Note", "Sources", "Dictionary entry", "Examples in Ukrainian", "Examples in German"];

// A cell that starts with = + - or @ is a formula for Excel, so it gets an apostrophe, which Excel does not show.
const text = (value) => (/^[=+\-@\t\r]/.test(value) ? `'${value}` : value);
const cell = (value) => (/[",\r\n]/.test(text(value)) ? `"${text(value).replaceAll('"', '""')}"` : text(value));
const noteText = (note = "") => (typeof note === "string" ? note : note.en ?? Object.values(note)[0]);

const examples = (word, language) => (word.examples ?? []).map((example) => example[language].replaceAll("*", "")).join(" / ");

export function csv({ topics, sources, words }) {
  const rows = words.map((word) => [
    topics.find(({ id }) => id === word.topic).en,
    word.uk,
    word.standard ?? "",
    word.meaning.en,
    word.meaning.de ?? "",
    word.de,
    word.german_meaning?.en ?? word.meaning.en,
    word.german_meaning?.uk ?? word.standard ?? word.uk,
    word.german_meaning ? "yes" : "no",
    word.status,
    word.reason ?? "",
    (word.route?.via ?? []).join("; "),
    word.route?.root ?? "",
    noteText(word.note),
    word.sources.map(({ id }) => sources[id].short).join("; "),
    word.sources.find(({ url }) => url)?.url ?? "",
    examples(word, "uk"),
    examples(word, "de"),
  ]);
  return `\ufeff${[HEAD, ...rows].map((row) => row.map(cell).join(",")).join("\r\n")}\r\n`;
}
