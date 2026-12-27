import type { MoodDict } from './tr';

export const deMood: MoodDict = {
  question: 'Bevor du mit dieser Aufgabe beginnst: Wie fühlst du dich gerade?',
  hint: 'Es gibt kein Richtig oder Falsch. Ich habe einen Brief nur für dich.',
  skip: 'Erst mal überspringen',
  greeting: 'Liebe(r) {name},',
  signature: 'Von der Person, die dich am besten kennt:\ndir selbst 💛',
  another: 'Ein anderer Brief',
  start: 'Ich bin bereit, los geht’s',
  screenTitle: 'Mein zukünftiges Ich',
  opening: 'Du hast einen Brief 💌',
  labels: {
    unmotivated: 'Total unmotiviert',
    tired: 'Müde',
    stressed: 'Gestresst',
    anxious: 'Ängstlich',
    overwhelmed: 'Überfordert',
    unsure: 'Unentschlossen',
    calm: 'Ruhig',
    ready: 'Bereit',
    excited: 'Aufgeregt',
  },
  letters: {
    unmotivated: [
      'Ich weiß, du hast gerade null Lust auf „{task}“. Das ist keine Faulheit; dein Gehirn lässt den Anfang nur schwerer aussehen, als er ist.\n\nAbgemacht? Mach nur den ersten winzigen Schritt, über den Rest denken wir später nach. Die Lust kommt meistens nach dem Anfangen, nicht davor.',
      'Unmotiviert zu sein ist völlig normal, und ich werde dich nicht drängen.\n\nProbier es nur 2 Minuten: Öffne eine Sache für „{task}“, schau dir eine Sache an. Wenn du nach 2 Minuten aufhören willst, darfst du. Aber wahrscheinlich machst du weiter, denn so bist du.',
      'Heute keine Motivation, okay. Die brauchen wir auch nicht; ein kleiner Schritt reicht.\n\nDenk daran, wie leicht du dich fühlst, wenn „{task}“ erledigt ist. Schenk diese Leichtigkeit deinem zukünftigen Ich. Nur der erste Schritt, versprochen.',
    ],
    tired: [
      'Du bist müde, und ich sehe das. Du musst heute nicht perfekt sein.\n\nSuch dir den leichtesten Schritt von „{task}“ aus und mach ihn langsam. Langsam vorankommen ist auch vorankommen. Danach hast du dir eine schöne Pause verdient.',
      'Deine Energie ist vielleicht niedrig, aber nicht null, und das reicht.\n\nTrink ein Glas Wasser, lockere die Schultern und mach dann nur einen Schritt bei „{task}“. Sei nett zu dir; es trotz Müdigkeit zu versuchen, ist viel wert.',
      'Heute fahren wir im kleinen Gang, und das ist völlig okay.\n\nLass uns „{task}“ in kurzen Stücken machen, mit einem tiefen Atemzug nach jedem. Ich bin da und stolz auf dich.',
    ],
    stressed: [
      'Atme zuerst: vier Sekunden ein, vier halten, vier aus.\n\n„{task}“ ist nicht so groß, wie es aussieht. Du musst nicht alles jetzt machen, nur den nächsten kleinen Schritt. Eins nach dem anderen. Du schaffst das.',
      'Stress zeigt, dass dir das wichtig ist, und das ist nichts Schlechtes.\n\nKonzentrier dich jetzt nur auf diesen Moment. Ein Schritt bei „{task}“, dann noch einer. Den Rest übernimmt der Timer.',
      'Leg alles andere in deinem Kopf erst mal beiseite; es kann warten.\n\nDeine einzige Aufgabe ist gerade „{task}“, und davon nur der erste Schritt. Lass die Schultern sinken, entspann den Kiefer. Wir machen es ruhig fertig, ohne Eile.',
    ],
    anxious: [
      'Angst zeigt, dass es dir wichtig ist. Mut heißt nicht, keine Angst zu haben, sondern es trotzdem zu versuchen.\n\nDer erste Schritt von „{task}“ ist klein und sicher. Fehler sind erlaubt. Ich bin immer auf deiner Seite.',
      'Bedank dich bei dem besorgten Teil in dir; er will dich schützen. Aber diesmal sitzt du am Steuer.\n\nSelbst wenn „{task}“ schiefgeht, ist es nicht das Ende der Welt. Wahrscheinlich läuft es viel besser, als du denkst. Fang einfach an.',
      'Du hattest schon vor anderen Dingen Angst und hast sie alle geschafft. Das hier ist eins davon.\n\nDu musst bei „{task}“ nicht perfekt sein; es zu versuchen reicht. Mach einen kleinen Schritt und schau dann, wie du dich fühlst.',
    ],
    overwhelmed: [
      'Es fühlt sich an, als käme alles gleichzeitig auf dich zu, ich weiß. Aber gerade schauen wir nur auf eine Sache: „{task}“.\n\nUnd die ist schon in kleine Schritte geteilt. Der Rest der Liste existiert gerade nicht. Nur der erste Schritt, der Rest später.',
      'Halt an und atme durch. Du musst heute nicht alles lösen.\n\nSchau nicht auf den ganzen Berg, nur auf den einen Stein vor dir. Der erste Stein von „{task}“ ist winzig. Heb ihn auf, dann schauen wir zum nächsten.',
      'Überfordert zu sein heißt, dass dir vieles wichtig ist. Aber du musst nicht alles auf einmal tragen.\n\nFür jetzt nur „{task}“. Lass den Timer laufen und mach nur einen Schritt. Über den Rest denken wir später gemeinsam nach.',
    ],
    unsure: [
      'Nicht zu wissen, wo man anfangen soll, ist ganz normal. Deshalb haben wir die Arbeit für dich in kleine Schritte geteilt.\n\nSchau dir den ersten Schritt von „{task}“ an und mach nur den. Tun statt grübeln beendet Unentschlossenheit am schnellsten.',
      'Warte nicht auf den perfekten Start; er kommt vielleicht nie. Jeder Anfang ist besser als keiner.\n\nWähl den Schritt von „{task}“, der am leichtesten aussieht. Es gibt keine falsche Wahl. Der Weg wird klarer, während du gehst.',
      'Vielleicht bist du gerade verwirrt, und das ist okay. Klarheit kommt meistens nach dem Anfangen.\n\nMach den ersten Schritt von „{task}“ und frag dich: „Was kommt als Nächstes?“ Die Antwort ergibt sich von dort. Ich glaube an dich.',
    ],
    calm: [
      'Ruhig zu sein ist ein wunderbarer Anfang. Lass uns diese friedliche Energie nutzen.\n\nGeh „{task}“ Schritt für Schritt an, ohne Eile. Wenn du fertig bist, kommt zu dieser Ruhe noch ein bisschen Stolz dazu.',
      'Heute ist ein schönes Gleichgewicht in dir; pass gut darauf auf.\n\nSteig in deinem eigenen Tempo in „{task}“ ein. Leg das Handy weg und bleib nur bei dieser einen Sache. In diesem Zustand leistest du großartige Arbeit.',
      'Ein ruhiger Kopf ist dein stärkstes Werkzeug, und jetzt ist genau der richtige Zeitpunkt.\n\nVergiss nicht, dich zu belohnen, wenn „{task}“ erledigt ist. Danke, dass du heute gut auf dich achtest.',
    ],
    ready: [
      'Genau so! Wenn du dich bereit fühlst, lassen wir diese Energie nicht warten.\n\nStarte den Timer für „{task}“ und lass dich treiben. Stell dir jetzt schon vor, wie gut du dich danach fühlst.',
      'Bereit zu sein ist die halbe Arbeit; jetzt fehlt nur noch das Machen.\n\n„{task}“ ist nicht zu viel für dich. Konzentrier dich, geh Schritt für Schritt und sei stolz auf dich. Los geht’s!',
      'Merk dir dieses Gefühl: bereit und stark. Denk am nächsten schweren Tag an diesen Moment.\n\nJetzt ist Zeit für „{task}“. Schließ alles, was dich ablenkt, und leg los. Ich weiß, dass du es schaffst.',
    ],
    excited: [
      'Diese Aufregung ist großartig! Machen wir sie zum Treibstoff für „{task}“.\n\nEin kleiner Tipp: Aufregung lässt dich vielleicht alles auf einmal anfangen wollen. Konzentrier dich nur auf den nächsten Schritt, damit deine Energie bis zum Ende reicht.',
      'Wie schön, dass du aufgeregt bist; diese Energie steckt an!\n\nStarte den Timer für „{task}“ und mach mit diesem guten Gefühl weiter. Vergiss nicht, am Ende zu feiern; du hast es verdient.',
      'Lieb diesen Funken in dir; heute kannst du Großes schaffen.\n\nFang mit „{task}“ an und geh Schritt für Schritt. Denk an kurze Pausen, damit deine Begeisterung nicht verpufft. Zeig dir, was du kannst!',
    ],
  },
};
