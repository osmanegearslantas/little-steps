import type { MoodDict } from './tr';

export const esMood: MoodDict = {
  question: 'Antes de empezar esta tarea, ¿cómo te sientes ahora mismo?',
  hint: 'No hay respuestas correctas ni incorrectas. Tengo una carta para ti.',
  skip: 'Saltar por ahora',
  greeting: 'Querido/a {name}:',
  signature: 'De quien mejor te conoce,\ntú 💛',
  another: 'Otra carta',
  start: 'Estoy listo, empecemos',
  screenTitle: 'Mi yo del futuro',
  opening: 'Tienes una carta 💌',
  labels: {
    unmotivated: 'Muy desmotivado',
    tired: 'Cansado',
    stressed: 'Estresado',
    anxious: 'Asustado',
    overwhelmed: 'Agobiado',
    unsure: 'Indeciso',
    calm: 'Tranquilo',
    ready: 'Listo',
    excited: 'Emocionado',
  },
  letters: {
    unmotivated: [
      'Sé que ahora mismo no tienes ningunas ganas de “{task}”. No es pereza; tu cerebro solo hace que empezar parezca más difícil de lo que es.\n\n¿Trato hecho? Haz solo el primer pasito y luego pensamos en el resto. Las ganas suelen llegar después de empezar, no antes.',
      'Estar desmotivado es totalmente normal y no te voy a presionar.\n\nPrueba solo 2 minutos: abre una cosa para “{task}”, mira una sola cosa. Si después de 2 minutos quieres parar, puedes. Pero seguramente seguirás, porque siempre lo haces.',
      'Hoy no hay motivación, vale. No la necesitamos; basta con un paso pequeño.\n\nRecuerda lo ligero que te sentirás cuando termines “{task}”. Regálale esa ligereza a tu yo del futuro. Solo el primer paso, prometido.',
    ],
    tired: [
      'Estás cansado y lo veo. Hoy no tienes que ser perfecto.\n\nElige el paso más fácil de “{task}” y hazlo despacio. Avanzar lento también es avanzar. Cuando termines, te habrás ganado un buen descanso.',
      'Puede que tengas poca energía, pero no es cero, y con eso basta.\n\nBebe un vaso de agua, relaja los hombros y da solo un paso en “{task}”. Sé amable contigo; intentarlo estando cansado vale muchísimo.',
      'Hoy vamos en marcha lenta y no pasa nada.\n\nHagamos “{task}” en trocitos, con una respiración profunda después de cada uno. Estoy aquí y estoy orgulloso de ti.',
    ],
    stressed: [
      'Primero respira: inhala cuatro segundos, aguanta cuatro, exhala cuatro.\n\n“{task}” no es tan grande como parece. No tienes que hacerlo todo ahora, solo el siguiente paso pequeño. Una cosa a la vez. Puedes con esto.',
      'El estrés muestra que esto te importa, y eso no es malo.\n\nAhora céntrate solo en este momento. Un paso de “{task}”, y luego otro. Deja el resto al temporizador.',
      'Deja a un lado todo lo demás que tienes en la cabeza; puede esperar.\n\nTu única tarea ahora es “{task}”, y solo su primer paso. Baja los hombros, relaja la mandíbula. Lo terminaremos con calma, sin prisas.',
    ],
    anxious: [
      'Tener miedo muestra que esto te importa. El valor no es no tener miedo, sino intentarlo aun con miedo.\n\nEl primer paso de “{task}” es pequeño y seguro. Equivocarse está permitido. Siempre estoy de tu lado.',
      'Dale las gracias a la parte de ti que se preocupa; intenta protegerte. Pero esta vez el volante lo llevas tú.\n\nAunque “{task}” saliera mal, no sería el fin del mundo. Lo más probable es que salga mucho mejor de lo que piensas. Solo empieza.',
      'Ya has tenido miedo a otras cosas y las superaste todas. Esta es una más.\n\nNo tienes que hacer “{task}” perfecto; basta con intentarlo. Da un paso pequeño y luego mira cómo te sientes.',
    ],
    overwhelmed: [
      'Sé que parece que todo te cae encima a la vez. Pero ahora solo miramos una cosa: “{task}”.\n\nY ya está dividida en pasos pequeños. El resto de la lista, por ahora, no existe. Solo el primer paso; lo demás, después.',
      'Para y respira. No tienes que resolverlo todo hoy.\n\nNo mires la montaña entera, solo la piedra que tienes delante. La primera piedra de “{task}” es diminuta. Levántala y luego miramos la siguiente.',
      'Sentirte agobiado significa que te importan muchas cosas. Pero no tienes que cargarlas todas a la vez.\n\nPor ahora, solo “{task}”. Que empiece el temporizador y da un solo paso. Lo demás lo pensaremos juntos después.',
    ],
    unsure: [
      'No saber por dónde empezar es muy normal. Por eso dividimos el trabajo en pasos pequeños para ti.\n\nMira el primer paso de “{task}” y haz solo ese. Hacer en lugar de pensar es lo que más rápido acaba con la indecisión.',
      'No esperes el comienzo perfecto; puede que nunca llegue. Cualquier comienzo es mejor que ninguno.\n\nElige el paso de “{task}” que parezca más fácil. No hay elección equivocada. El camino se aclara al moverte.',
      'Puede que te sientas confuso, y está bien. La claridad suele llegar después de empezar.\n\nHaz el primer paso de “{task}” y pregúntate: “¿Qué sigue?”. La respuesta saldrá de ahí. Confío en ti.',
    ],
    calm: [
      'Estar tranquilo es un comienzo estupendo. Aprovechemos esta energía serena.\n\nAvanza en “{task}” paso a paso, sin prisas. Al terminar, sumarás un poco de orgullo a esta calma.',
      'Hoy hay un bonito equilibrio en ti; cuídalo.\n\nEntra en “{task}” a tu propio ritmo. Deja el móvil a un lado y quédate solo con esto. En este estado haces un gran trabajo.',
      'Una mente tranquila es tu mejor herramienta, y ahora es el momento perfecto.\n\nNo olvides darte un pequeño premio cuando termines “{task}”. Gracias por cuidarte hoy.',
    ],
    ready: [
      '¡Eso es! Si te sientes listo, no hagamos esperar a esta energía.\n\nInicia el temporizador para “{task}” y déjate llevar. Imagina ya lo bien que te sentirás al terminar.',
      'Estar listo es la mitad del trabajo; solo queda hacerlo.\n\n“{task}” no es demasiado para ti. Concéntrate, ve paso a paso y siéntete orgulloso. ¡Vamos!',
      'Recuerda esta sensación: listo y fuerte. Piensa en este momento el próximo día difícil.\n\nAhora toca “{task}”. Cierra todo lo que te distraiga y brilla. Sé que lo lograrás.',
    ],
    excited: [
      '¡Qué emoción tan genial! Convirtámosla en combustible para “{task}”.\n\nUn pequeño consejo: la emoción puede hacer que quieras lanzarte a todo a la vez. Céntrate solo en el siguiente paso para que la energía te dure hasta el final.',
      '¡Qué bonito que estés emocionado! Esta energía se contagia.\n\nInicia el temporizador para “{task}” y avanza con esta buena sensación. No olvides celebrarlo al terminar; te lo mereces.',
      'Quiere a esa chispa que tienes dentro; hoy puedes hacer cosas geniales.\n\nEmpieza con “{task}” y avanza paso a paso. Haz pausas cortas para que la emoción no se agote. ¡Demuéstrate de lo que eres capaz!',
    ],
  },
};
