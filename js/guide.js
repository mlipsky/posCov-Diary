// Ratgeber: allgemeine Informationen mit Quelle. Diese Datei kennt die Einträge bewusst nicht
// und darf nichts aus store.js oder stats.js laden. So kann nie eine persönliche Empfehlung daraus werden.
export const CHECKED = '18.12.2026';
const S = {
  bmg: ['Bundesgesundheitsministerium: Neue Leitlinie zu Long-/Post-COVID, November 2026', 'https://www.bmg-longcovid.de/zeitstrahl/neue-s2k-leitlinie-und-patientenleitlinie-zu-long-/post-covid-veroeffentlicht'],
  awmf: ['AWMF-Leitlinie 020-027 mit Patientenfassung, Stand Oktober 2026 (zum Weiterlesen)', 'https://register.awmf.org/de/leitlinien/detail/020-027'],
  patient: ['AWMF-Patientenleitlinie Long/Post-COVID, Vorgängerfassung von 2024', 'https://register.awmf.org/assets/guidelines/020-027p1_S1_Post_COVID_Long_COVID_2025-08-verlaengert.pdf'],
  care: ['MedUni Wien: Pflegeanleitung bei ME/CFS, 2025', 'https://public-health.meduniwien.ac.at/fileadmin/content/OE/public-health/Primary_Care_Medicine/PDFs/2025.8_Pflegeanleitung_MECFS.pdf'],
  help: ['gesund.bund.de: Notfallnummern, Stand Oktober 2025', 'https://gesund.bund.de/notfallnummern'],
};
// Bausteine: { p } Absatz, { h } Zwischentitel, { list } Liste, { call } Telefonknopf, { figure } Zeichnung
export const CARDS = [
  { id: 'notfall', title: 'Wann zum Arzt oder 112', teaser: 'Warnzeichen und Nummern', urgent: true, body: [
    { p: 'Nicht alles ist ein Crash. Bei diesen Zeichen sofort den Notruf wählen, auch im Zweifel:' },
    { list: ['starke Schmerzen oder Enge in der Brust', 'Atemnot, vor allem wenn sie plötzlich beginnt', 'blaue Lippen oder blaues Gesicht', 'Ohnmacht oder Bewusstlosigkeit', 'plötzlich Lähmung, hängender Mundwinkel, Seh- oder Sprachstörung'] },
    { call: '112', text: 'Notruf 112' },
    { h: 'Dringend, aber nicht lebensbedrohlich' }, { p: 'Während der Sprechzeiten in der Hausarztpraxis anrufen, sonst beim ärztlichen Bereitschaftsdienst.' }, { call: '116117', text: 'Bereitschaftsdienst 116 117' },
    { h: 'Bald in der Praxis abklären' }, { list: ['neue oder deutlich stärkere Beschwerden', 'schneller oder unregelmäßiger Herzschlag', 'Schwindel beim Aufstehen', 'ein Crash, der viel länger dauert als sonst'] },
    { h: 'Wenn dir alles zu viel wird' }, { p: 'Die Telefonseelsorge ist Tag und Nacht da, kostenlos und anonym. Wenn du daran denkst, dir das Leben zu nehmen, ruf dort an oder wähle 112. Sag wenn möglich auch jemandem in deiner Nähe Bescheid.' }, { call: '116123', text: 'Telefonseelsorge 116 123' },
    { p: 'Die Nummern gelten in Deutschland.' }], sources: ['help', 'patient'] },
  { id: 'pem', title: 'Was ist ein Crash?', teaser: 'PEM einfach erklärt', body: [
    { p: 'Nach einer Belastung werden die Beschwerden deutlich schlimmer. Fachleute nennen das Post-Exertionelle Malaise, kurz PEM. Viele sagen Crash.' },
    { figure: 'pem' },
    { h: 'Oft kommt er verspätet' }, { p: 'Er kann sofort beginnen oder erst 12 bis 72 Stunden später. Er kann Stunden, Tage oder Wochen dauern, manchmal länger. Deshalb ist der Zusammenhang schwer zu erkennen.' },
    { h: 'Was ihn auslösen kann' }, { list: ['körperliche Anstrengung, auch kleine', 'Konzentration, zum Beispiel am Bildschirm', 'Gefühle und Gespräche, auch schöne', 'Reize wie Licht und Lärm'] },
    { p: 'Nicht alle mit Long oder Post COVID haben PEM. Ob es bei dir so ist, klärst du am besten ärztlich, denn davon hängt die Behandlung ab.' }], sources: ['bmg', 'patient', 'awmf'] },
  { id: 'pacing', title: 'Pacing', teaser: 'Mit der eigenen Energie haushalten', body: [
    { p: 'Pacing heißt, unter der eigenen Belastungsgrenze zu bleiben. Es ist kein Training. Ziel ist, Crashs möglichst zu vermeiden.' },
    { h: 'Vier Hilfen' }, { list: ['Tempo: langsamer machen und Pausen einlegen, bevor du erschöpft bist', 'Planen: Anstrengendes über Tage verteilen', 'Priorisieren: Was muss heute sein? Was kann warten oder wegfallen?', 'Position: sitzen statt stehen, Wichtiges in Griffweite legen'] },
    { h: 'Frühe Zeichen ernst nehmen' }, { p: 'Das können Kopfschmerzen, mehr Nebel im Kopf oder eine schwächere Stimme sein. Dann die Tätigkeit möglichst gleich beenden.' },
    { h: 'Gute Tage' }, { p: 'An guten Tagen ist es verlockend, alles nachzuholen. Auch dann gilt die Grenze.' },
    { h: 'Bewegung' }, { p: 'Bei PEM nicht versuchen, die Belastung einfach immer weiter zu steigern. Das kann die Beschwerden verschlimmern. Sich mehr zu schonen als nötig ist aber auch nicht das Ziel. Was für dich passt, besprichst du mit deiner Praxis.' }], sources: ['bmg', 'patient', 'awmf'] },
  { id: 'schlecht', title: 'An schlechten Tagen', teaser: 'Weniger ist genug', body: [
    { h: 'Jetzt' }, { list: ['Alles weglassen, was warten kann', 'Licht und Geräusche verringern', 'Trinken, Essen und Handy in Griffweite legen', 'Kurz Bescheid sagen. Ein Zeichen oder Wort reicht'] },
    { h: 'In einer besseren Phase vorbereiten' }, { list: ['Einfaches Essen auf Vorrat', 'Augenmaske und Ohrstöpsel am Bett', 'Absprechen, wer einkauft oder kocht', 'Eine fertige Nachricht zum Absagen von Terminen'] },
    { p: 'Das Tagebuch darf leer bleiben. Energie und Crash reichen, und du kannst später nachtragen.' },
    { p: 'Dauert es viel länger als sonst oder kommt etwas Neues dazu, ruf in der Praxis an.' }], sources: ['care', 'patient'] },
  { id: 'termin', title: 'Arzttermin vorbereiten', teaser: 'Damit das Wichtige zur Sprache kommt', body: [
    { h: 'Mitnehmen' }, { list: ['den Arztbericht aus dieser App', 'vorhandene Befunde und Arztbriefe', 'die drei wichtigsten Fragen, aufgeschrieben'] },
    { h: 'Beispiele aus dem Alltag nennen' }, { p: '„Nach zehn Minuten Einkaufen lag ich zwei Tage im Bett“ sagt mehr als „Ich bin immer müde“. Beschreib, was du nicht mehr kannst, wie oft das vorkommt und wie lange die Erholung dauert.' },
    { h: 'Den Termin leichter machen' }, { list: ['Nach einem ruhigen Wartebereich oder einer Videosprechstunde fragen', 'Jemanden mitnehmen, der mitschreibt', 'Den Tag davor und danach freihalten'] },
    { h: 'Vorsicht bei teuren Angeboten' }, { p: 'Blutwäsche und Sauerstoff-Überdrucktherapie empfahl die Patientenleitlinie von 2024 nur innerhalb von Studien. Sprich auch Nahrungsergänzungsmittel vorher in der Praxis an.' }], sources: ['patient', 'awmf'] },
  { id: 'angehoerige', title: 'Für Angehörige', teaser: 'Was entlastet und was Druck macht', body: [
    { h: 'Das hilft oft' }, { list: ['Konkret anbieten: „Ich koche heute“ statt „Sag, wenn du was brauchst“', 'Kurze Fragen stellen, die man mit Ja oder Nein beantworten kann', 'Ein Zeichen vereinbaren, das „Stopp, es reicht“ bedeutet', 'Besuche kurz halten und kurzfristige Absagen nicht übelnehmen', 'Laute Arbeiten ankündigen, auf Parfüm verzichten'] },
    { h: 'Das macht Druck' }, { list: ['„Du musst kämpfen“', '„Ein bisschen Bewegung tut dir gut“', '„Gestern ging es doch auch“'] },
    { p: 'Ein guter Moment heißt nicht, dass genug Kraft für mehr da ist. Der Crash kann später kommen.' },
    { h: 'Wer entscheidet' }, { p: 'Sprecht in einer ruhigen Phase ab, wobei Hilfe erwünscht ist. Das Tagebuch gehört der Person, die es führt.' },
    { h: 'Auch an dich denken' }, { p: 'Verteilt Aufgaben auf mehrere Schultern. Deine Grenzen zählen auch.' }], sources: ['care', 'patient'] },
];
export const sourcesOf = card => card.sources.map(k => S[k]);
