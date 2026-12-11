import type { ExerciseExecutionGuide } from './types'

/**
 * Guías técnicas paso a paso para los 30 ejercicios de `src/data/catalog/baseCore.ts`.
 * Cubre las secciones 4.1 a 4.5 del PRD v1.4:
 * - 4.1 Bloque León (Freeletics): n.º 1–11
 * - 4.2 Bloque Bebé / DNS: n.º 12–16
 * - 4.3 Ejercicios Originales Ancestrales: n.º 17–20
 * - 4.4 Cierre Felino Integrado: n.º 21–25
 * - 4.5 Bloque Elástico, Espiral y Ancestral: n.º 26–30
 */
export const BASE_CORE_EXECUTION_GUIDES: readonly ExerciseExecutionGuide[] = [
  // ============================================================================
  // 4.1 Bloque León (Mapeados a Nomenclatura Freeletics) — n.º 1 a 11
  // ============================================================================
  {
    exercise_id: 'leon-pullups-passive-hang',
    starting_position:
      'Colócate bajo una barra firme y agárrala con las palmas mirando al frente (agarre prono), ligeramente más ancho que tus hombros y rodeando la barra con los pulgares. Cuélgate con los brazos totalmente estirados, piernas largas y juntas ligeramente adelantadas (posición hollow suave), glúteos y abdomen activos y mirada al frente.',
    step_summaries: [
      'Activar escápulas abajo',
      'Tracción de pecho a barra',
      'Barbilla clara, cuello neutro',
      'Bajada controlada y extensión',
      'Frenar dominadas en límite',
      'Cuelgue pasivo descompresivo',
    ],
    execution_steps: [
      'Inicia cada repetición bajando y activando las escápulas (separando los hombros de las orejas) antes de flexionar los codos.',
      'Tira con potencia llevando la parte alta del pecho hacia la barra y dirigiendo los codos hacia abajo y ligeramente hacia delante, sin patadas ni balanceos de piernas.',
      'Sube hasta pasar con claridad la barbilla por encima de la barra manteniendo el cuello neutro, sin estirar el mentón hacia arriba.',
      'Desciende de forma controlada hasta extender por completo los codos sin soltar de golpe los hombros y encadena la siguiente subida mientras mantengas técnica limpia.',
      'En el instante exacto en que no puedas completar una subida más sin tirones ni balanceo, detén las dominadas sin soltarte de la barra.',
      'Quédate en cuelgue pasivo con brazos totalmente estirados, dejando que los hombros suban suavemente hacia las orejas para descomprimir toda la columna hasta agotar el tiempo o hasta que el agarre ceda con seguridad.',
    ],
    breathing_and_tempo:
      'Exhala con firmeza durante la subida e inhala en el descenso; durante el cuelgue pasivo final respira largo y lento por la nariz. Subida explosiva y limpia, bajada controlada de 1–2 segundos.',
    target_sensation:
      'Tracción potente de dorsales, escápulas y agarre con el tronco firme en bloque; al pasar al cuelgue final, alivio y estiramiento largo desde las manos hasta la zona lumbar.',
    common_mistakes: [
      {
        error: 'Dar tirones con las rodillas o balancear el cuerpo para sacar las últimas repeticiones.',
        correction:
          'En cuanto necesites impulso de piernas, se acabó la fase de dominadas: pasa directamente al cuelgue pasivo.',
      },
      {
        error: 'Acortar el recorrido sin estirar los codos abajo o estirando el cuello arriba.',
        correction:
          'Extiende los brazos por completo en cada bajada y dirige el pecho —no la barbilla— hacia la barra.',
      },
      {
        error: 'Soltar los hombros de golpe al entrar en el cuelgue pasivo.',
        correction:
          'Transiciona con suavidad dejando que la gravedad alargue la columna de forma gradual.',
      },
    ],
    stop_signal:
      'Corta las dominadas al perder la limpieza del tirón o aparecer balanceo y pasa al cuelgue pasivo; suelta la barra cuando los dedos empiecen a abrirse o notes molestia aguda en hombro o codo.',
  },
  {
    exercise_id: 'leon-chinups-iso-90',
    starting_position:
      'Colócate bajo una barra firme y sujétala con agarre supino (palmas mirando hacia ti) justo al ancho de tus hombros, rodeando la barra con los pulgares. Cuélgate con los brazos totalmente estirados, piernas largas y juntas con los pies ligeramente adelantados, cadera neutra, abdomen firme y mirada al frente.',
    step_summaries: [
      'Activar escápulas abajo',
      'Subir pecho hacia la barra',
      'Superar barra sin tensar cuello',
      'Bajar en control hasta extender',
      'Entrar en isometría a 90°',
      'Sostener bloqueo hasta límite',
    ],
    execution_steps: [
      'Inicia cada repetición deprimiendo y asentando las escápulas lejos de las orejas mientras mantienes los brazos largos y el abdomen firme.',
      'Tira con potencia llevando la parte alta del pecho hacia la barra y dirigiendo los codos hacia abajo pegados a los costados, sin balancear las piernas.',
      'Supera la barra con claridad manteniendo el pecho orgulloso y el cuello neutro, sin proyectar el mentón hacia arriba ni redondear los hombros adelante.',
      'Desciende con firmeza hasta extender por completo los codos sin soltar de golpe la cintura escapular y encadena repeticiones mientras el tirón siga limpio.',
      'En el instante en que alcances tu límite técnico de subida, ayúdate con un pequeño apoyo o impulso controlado para fijar el cuerpo con los codos flexionados exactamente a 90 grados.',
      'Lucha contra la gravedad sosteniendo ese ángulo con antebrazos, dorsales y núcleo bloqueados hasta que los codos comiencen a abrirse o pierdas la alineación del torso.',
    ],
    breathing_and_tempo:
      'Exhala con firmeza en cada subida e inhala en el descenso; durante la isometría a 90° realiza respiraciones nasales cortas y constantes sin apnea. Subida potente y bajada controlada de 1–2 segundos.',
    target_sensation:
      'Tracción compacta de bíceps, braquiales, dorsales y agarre con el cuerpo en bloque, seguida de una tensión isométrica profunda y estable en brazos y espalda alta.',
    common_mistakes: [
      {
        error: 'Encoger los hombros hacia las orejas al subir o durante la isometría a 90 grados.',
        correction:
          'Lleva los codos hacia tus costillas y mantén el pecho abierto alejando en todo momento los hombros del cuello.',
      },
      {
        error: 'Dejar los codos semiflexionados abajo para sacar repeticiones más rápido.',
        correction:
          'Extiende los brazos por completo en cada bajada antes de iniciar la siguiente tracción limpia.',
      },
      {
        error: 'Contener la respiración o patalear al entrar en el aguante isométrico.',
        correction:
          'Al agotarse la subida estricta, colócate con control a 90 grados y mantén una respiración rítmica continua.',
      },
    ],
    stop_signal:
      'Corta las dominadas al aparecer balanceo o tirones y termina la isometría en cuanto los codos se abran por debajo de 90°, los hombros colapsen o notes tirón agudo en codo o bíceps.',
  },
  {
    exercise_id: 'leon-explosive-pushups-plank',
    starting_position:
      'Adopta posición de plancha alta sobre el suelo apoyando las palmas algo más anchas que tus hombros con los dedos abiertos y activos. Apoya las puntas de los pies al ancho de las caderas, alinea talones, cadera y hombros en una recta firme con glúteos y abdomen tensos, y fija la mirada unos centímetros por delante de tus dedos.',
    step_summaries: [
      'Bloquear eje de plancha alta',
      'Descender en control a 45°',
      'Empuje balístico con despegue',
      'Amortiguar suave el aterrizaje',
      'Pasar a flexiones estrictas',
      'Sostener plancha alta final',
    ],
    execution_steps: [
      'Empuja el suelo separando ligeramente las escápulas y bloquea glúteos y abdomen para consolidar todo el cuerpo como una tabla rígida.',
      'Flexiona los codos en diagonal trasera a unos 45 grados respecto al torso bajando en una sola pieza hasta que el pecho roce el suelo.',
      'Empuja el suelo con máxima intención balística intentando despegar las palmas unos centímetros manteniendo cadera y tronco completamente alineados.',
      'Aterriza en silencio con dedos abiertos y codos ligeramente blandos, absorbiendo la caída con elasticidad directamente hacia la siguiente bajada.',
      'Cuando pierdas la potencia para despegar las manos con limpieza, encadena sin pausa flexiones estrictas manteniendo la máxima intención de velocidad al subir.',
      'En el primer descenso evidente de velocidad concéntrica, extiende los brazos y sostén la plancha alta con cuerpo bloqueado hasta completar el tiempo.',
    ],
    breathing_and_tempo:
      'Inhala en la bajada y suelta una exhalación corta y potente en cada empuje explosivo; en la plancha final respira nasal y constante. Descenso controlado de 1 segundo y subida a máxima velocidad.',
    target_sensation:
      'Empuje elástico y conectado desde las palmas hasta las puntas de los pies a través de pecho, tríceps y abdomen, con aterrizajes suaves y cero rebote lumbar.',
    common_mistakes: [
      {
        error: 'Hundir la zona lumbar o despegar el pecho antes que la cadera al empujar.',
        correction:
          'Aprieta glúteos y abdomen antes de bajar para que hombros, cadera y rodillas suban siempre a la vez.',
      },
      {
        error: 'Abrir los codos a 90 grados sobrecargando la parte anterior del hombro.',
        correction:
          'Rota suavemente las manos hacia fuera contra el suelo y dirige los codos a 45 grados detrás de tus hombros.',
      },
      {
        error: 'Caer con los codos rígidos golpeando fuerte las muñecas tras el despegue.',
        correction:
          'Amortigua el contacto doblando suavemente los codos al tocar o pasa ya a flexiones estrictas sin despegue.',
      },
    ],
    stop_signal:
      'Pasa a plancha alta en la primera subida claramente más lenta o pesada, y corta la plancha si la cadera se hunde, tiemblan los brazos o notas molestia en muñecas u hombros.',
  },
  {
    exercise_id: 'leon-hindu-pushups',
    starting_position:
      'Colócate en «V» invertida con los pies algo más anchos que tus caderas buscando apoyar los talones en el suelo y las manos firmes algo más anchas que tus hombros. Eleva los isquiones hacia el techo alargando la columna en una línea diagonal desde las manos hasta la pelvis, con la cabeza entre los brazos y la mirada hacia tus rodillas.',
    step_summaries: [
      'Asentar la V invertida alta',
      'Descender en picado bajo',
      'Deslizar pecho entre las manos',
      'Abrir pecho en extensión activa',
      'Recoger abdomen y subir cadera',
      'Volver fluido a V invertida',
    ],
    execution_steps: [
      'Presiona firmemente el suelo con dedos abiertos elevando la cadera hacia el techo mientras estiras toda la espalda y la cadena posterior.',
      'Flexiona los codos hacia atrás descendiendo la frente y el pecho hacia el suelo en trayectoria curva, como si pasaras por debajo de una valla baja.',
      'Desliza el pecho muy cerca del suelo avanzando entre las manos mientras la cadera baja con control sin tocar en ningún momento con rodillas ni pelvis.',
      'Extiende los brazos abriendo el pecho hacia delante, aleja los hombros de las orejas, activa suavemente los glúteos y lleva la mirada al horizonte.',
      'Inicia el regreso recogiendo ligeramente la barbilla y el abdomen mientras empujas el suelo con fuerza hacia atrás con ambas palmas.',
      'Eleva de nuevo los isquiones hasta recuperar la «V» invertida completa y enlaza la siguiente onda en un flujo continuo sin pausas bruscas.',
    ],
    breathing_and_tempo:
      'Inhala mientras te sumerges hacia delante y abres el pecho en extensión; exhala al empujar la cadera atrás hacia la «V» invertida. Ritmo ondulante y fluido de 3–4 segundos por ciclo.',
    target_sensation:
      'Empuje continuo y elegante que une fuerza de hombros y tríceps con apertura torácica amplia y estiramiento elástico de espalda e isquiotibiales.',
    common_mistakes: [
      {
        error: 'Dejar caer la pelvis o las rodillas al suelo quebrando la espalda baja.',
        correction:
          'Mantén muslos y glúteos activos en el aire y proyecta el esternón hacia delante sin colapsar la zona lumbar.',
      },
      {
        error: 'Encoger los hombros contra las orejas al extender los brazos arriba.',
        correction:
          'Empuja activamente el suelo con las palmas al abrir el pecho para sostener el cuello largo y libre.',
      },
      {
        error: 'Acortar el retorno sin subir de nuevo por completo a la «V» invertida.',
        correction:
          'Empuja la cadera bien arriba y atrás en cada repetición para restaurar la extensión torácica y de hombros.',
      },
    ],
    stop_signal:
      'Detén el bloque o cambia a la versión en antebrazos en cuanto la pelvis toque el suelo, los hombros se encojan hacia el cuello o notes pinzamiento lumbar o de muñeca.',
  },
  {
    exercise_id: 'leon-sprawls',
    starting_position:
      'Colócate de pie en postura atlética con los pies al ancho de los hombros y las puntas ligeramente abiertas, rodillas desbloqueadas, cadera neutra y columna erguida. Mantén los brazos relajados a los costados listos para reaccionar y la mirada firme al horizonte.',
    step_summaries: [
      'Agacharse rápido y apoyar manos',
      'Lanzar piernas a plancha sólida',
      'Frenar cadera sin hundir lumbar',
      'Recoger pies a sentadilla baja',
      'Alinear torso y extender arriba',
      'Enlazar nueva reacción fluida',
    ],
    execution_steps: [
      'Flexiona rápido caderas y rodillas para bajar el centro de gravedad y planta ambas palmas firmes en el suelo justo por delante de tus pies.',
      'Lanza ambas piernas hacia atrás de un solo impulso cayendo sobre las puntas en una plancha alta compacta con los hombros sobre las manos.',
      'Bloquea abdomen y glúteos en el instante del contacto para frenar la cadera en línea recta, evitando cualquier rebote o hundimiento lumbar.',
      'Recoge ambos pies con un tirón ágil hacia el exterior de tus manos aterrizando en sentadilla profunda con toda la planta y ambos talones apoyados.',
      'Eleva el pecho y empuja el suelo con firmeza para incorporarte totalmente erguido extendiendo cadera y rodillas sin añadir ningún salto vertical.',
      'Encadena de inmediato el siguiente descenso manteniendo el mismo ritmo eléctrico, silencioso y controlado en cada apoyo.',
    ],
    breathing_and_tempo:
      'Inhala brevemente al agacharte y exhala corto al lanzar los pies atrás y al incorporarte erguido. Ritmo ágil, compacto y sostenido de 1,5–2 segundos por repetición.',
    target_sensation:
      'Reacción rápida y estable entre el suelo y la vertical, con el abdomen absorbiendo el impulso de plancha y las piernas potentes sin castigo articular por saltos.',
    common_mistakes: [
      {
        error: 'Dejar que la cadera se desplome hacia el suelo al proyectar las piernas atrás.',
        correction:
          'Contrae abdomen y glúteos antes de que los pies aterricen atrás para frenar en una plancha completamente recta.',
      },
      {
        error: 'Aterrizar de puntillas con las rodillas cerradas al traer los pies hacia las manos.',
        correction:
          'Abre un poco más el apoyo de pies hacia fuera al recoger para caer con los talones planos en sentadilla sólida.',
      },
      {
        error: 'Añadir un salto vertical innecesario o levantarse con la espalda encorvada.',
        correction:
          'Saca el pecho antes de extender las piernas y termina firme de pie con los glúteos activos, sin saltar.',
      },
    ],
    stop_signal:
      'Corta el bloque en la primera repetición donde el salto atrás pierda velocidad, los apoyos suenen pesados o la zona lumbar empiece a hundirse al llegar a la plancha.',
  },
  {
    exercise_id: 'leon-split-lunges',
    starting_position:
      'Sitúate en postura de zancada amplia con el pie delantero apoyado por completo en el suelo y el pie trasero sobre la punta con el talón elevado. Mantén la cadera cuadrada al frente, el torso vertical con las costillas apiladas sobre la pelvis, los brazos doblados en postura natural de carrera y la mirada fija al horizonte.',
    step_summaries: [
      'Descender en zancada vertical',
      'Impulso vertical y cruce aéreo',
      'Aterrizaje silencioso y estable',
      'Encadenar rebotes explosivos',
      'Pasar a zancadas hacia atrás',
      'Empujar firme y cambiar pierna',
    ],
    execution_steps: [
      'Desciende verticalmente llevando la rodilla trasera hacia el suelo hasta casi rozarlo, manteniendo el peso equilibrado y la rodilla delantera alineada sobre el pie.',
      'Impúlsate con potencia hacia arriba desde ambas piernas ayudándote con un braceo cruzado natural para intercambiar las piernas con limpieza en el aire.',
      'Aterriza en silencio amortiguando con la cadera baja y la rodilla delantera firme hacia fuera, frenando la rodilla trasera justo antes de tocar el suelo.',
      'Encadena los cambios aéreos manteniendo el tronco erguido y la misma altura elástica sin dejar que la pelvis se incline hacia los lados.',
      'En el instante en que baje la altura del despegue o el aterrizaje pierda silencio, cambia sin detenerte a zancadas alternas hacia atrás rápidas y precisas.',
      'En cada zancada continua, empuja con toda la planta del pie adelantado para extenderte firme arriba y alterna piernas hasta notar caída de velocidad.',
    ],
    breathing_and_tempo:
      'Inhala al amortiguar la bajada y exhala corto y potente en cada despegue vertical; respira de forma rítmica al pasar a zancadas hacia atrás. Cadencia viva y explosiva sin pausas muertas.',
    target_sensation:
      'Propulsión elástica de glúteos y cuádriceps acompañada de aterrizajes mudos, rodillas estables y tronco completamente erguido.',
    common_mistakes: [
      {
        error: 'Dejar que la rodilla adelantada se venza hacia dentro al recibir el salto.',
        correction:
          'Clava el borde externo del pie delantero y proyecta la rodilla en dirección al dedo pequeño al amortiguar.',
      },
      {
        error: 'Golpear la rodilla trasera contra el suelo o inclinarse mucho hacia delante.',
        correction:
          'Alarga la coronilla hacia arriba y controla el descenso frenando a dos centímetros del suelo.',
      },
      {
        error: 'Seguir saltando cuando el aterrizaje ya suena pesado y desordenado.',
        correction:
          'Cambia de inmediato a zancadas hacia atrás estrictas en cuanto pierdas ligereza en el aire.',
      },
    ],
    stop_signal:
      'Pasa a zancadas hacia atrás al perder altura o silencio en el salto, y detén el bloque cuando caiga la velocidad de subida o notes fatiga inestable en rodillas o tobillos.',
  },
  {
    exercise_id: 'leon-continuous-squats',
    starting_position:
      'Colócate de pie con los pies al ancho de los hombros y las puntas ligeramente abiertas unos 10–15°, apoyando el peso por igual entre talón, base del dedo gordo y borde externo. Mantén la pelvis neutra, la espalda larga, los brazos relajados listos para equilibrar al frente y la mirada horizontal.',
    step_summaries: [
      'Iniciar bajada con cadera atrás',
      'Romper paralela con talones fijos',
      'Empuje potente con planta completa',
      'Coronar arriba sin bloqueo seco',
      'Enlazar ritmo constante y limpio',
      'Sostener velocidad hasta la caída',
    ],
    execution_steps: [
      'Inicia el descenso llevando la cadera atrás y abajo mientras proyectas las rodillas hacia las puntas de los pies y elevas los brazos al frente como contrapeso.',
      'Baja de forma continua hasta romper la paralela con la cadera manteniendo la columna neutra, el pecho abierto y ambos talones pegados al suelo.',
      'Empuja el suelo con toda la planta extendiendo rodillas y caderas con vigor (o despegando verticalmente si realizas la versión con salto).',
      'En la versión continua frena un instante antes de bloquear del todo las rodillas para mantener tensión fluida; en la versión con salto aterriza en silencio de metatarsos a talón.',
      'Enlaza el final de cada extensión directamente con el inicio de la siguiente bajada evitando pausas arriba o rebotes bruscos en el fondo.',
      'Mantén profundidad completa y ritmo constante en cada repetición hasta percibir la primera bajada real de velocidad.',
    ],
    breathing_and_tempo:
      'Inhala al descender abriendo las costillas y exhala con firmeza al empujar arriba. Ritmo continuo, ágil y constante de 1–1,5 segundos por repetición.',
    target_sensation:
      'Empuje uniforme desde pies enraizados a través de cuádriceps, glúteos y abdomen, con trayectoria vertical limpia y espalda relajada pero estable.',
    common_mistakes: [
      {
        error: 'Despegar los talones o juntar las rodillas hacia dentro al iniciar la subida.',
        correction:
          'Distribuye el peso sobre toda la planta y empuja suavemente las rodillas hacia fuera durante todo el recorrido.',
      },
      {
        error: 'Redondear la espalda baja en el fondo o volcar demasiado el pecho hacia el suelo.',
        correction:
          'Abre un poco más el apoyo de pies, mantén la mirada al horizonte y sostén el pecho orgulloso.',
      },
      {
        error: 'Recortar la bajada a medias sentadillas cuando las piernas empiezan a arder.',
        correction:
          'Conserva la profundidad completa por debajo de la paralela; si no puedes mantener rango y velocidad, termina el bloque.',
      },
    ],
    stop_signal:
      'Detén el bloque en la primera repetición en que la subida se ralentice visiblemente, acortes la profundidad o debas balancear el tronco para levantarte.',
  },
  {
    exercise_id: 'leon-bear-walk',
    starting_position:
      'Apoya ambas manos firmes en el suelo al ancho de tus hombros con los dedos abiertos y las puntas de los pies al ancho de tus caderas. Eleva la pelvis por encima de los hombros manteniendo piernas largas con una microflexión cómoda de rodillas, empuja el suelo para fijar las escápulas y dirige la mirada ligeramente por delante de tus manos.',
    step_summaries: [
      'Activar apoyo alto de oso',
      'Avanzar mano derecha y pie izq.',
      'Estabilizar escápulas y pelvis',
      'Avanzar mano izquierda y pie der.',
      'Encadenar marcha en espacio útil',
      'Sostener empuje y coordinación',
    ],
    execution_steps: [
      'Empuja activamente el suelo con brazos largos manteniendo la cadera alta, el cuello alineado con la columna y el abdomen conectado.',
      'Avanza al mismo tiempo la mano derecha y el pie izquierdo en un paso decidido, coordinado y firme sin dejar caer el peso de golpe.',
      'En el apoyo de ese par contralateral, mantén los hombros fuertes y frena la pelvis con el abdomen evitando balanceos exagerados de lado a lado.',
      'Desplaza al unísono la mano izquierda y el pie derecho reproduciendo la misma longitud de paso y ligereza en el apoyo.',
      'Encadena pasos continuos a lo largo del recorrido disponible; cuando llegues al límite, gira con control o gatea hacia atrás manteniendo el cruce opuesto.',
      'Sostén los brazos largos, las escápulas estables y el paso silencioso hasta notar pérdida de coordinación o fatiga de soporte.',
    ],
    breathing_and_tempo:
      'Respiración nasal rítmica y continua sincronizada con el paso, sin bloquear el pecho. Ritmo decidido y coordinado de aproximadamente un paso contralateral por segundo.',
    target_sensation:
      'Conexión potente en diagonal entre hombros, abdomen oblicuo, caderas e isquiotibiales, sintiendo cuatro apoyos firmes y elásticos sobre el suelo.',
    common_mistakes: [
      {
        error: 'Avanzar brazo y pierna del mismo lado rompiendo el patrón cruzado.',
        correction:
          'Baja la velocidad un momento y sincroniza conscientemente mano derecha con pie izquierdo antes de acelerar.',
      },
      {
        error: 'Hundir el pecho entre los hombros o doblar los codos al cargar el peso.',
        correction:
          'Empuja el suelo de forma constante con brazos largos y dedos activos para proteger hombros y muñecas.',
      },
      {
        error: 'Dar pasos demasiado largos balanceando violentamente la cadera.',
        correction:
          'Acorta ligeramente el paso y tensa el abdomen para trasladar el tronco recto hacia delante.',
      },
    ],
    stop_signal:
      'Detén el desplazamiento en cuanto pierdas la sincronía contralateral, los hombros se hundan hacia las orejas, los apoyos suenen pesados o notes fatiga aguda en muñecas.',
  },
  {
    exercise_id: 'leon-climbers',
    starting_position:
      'Colócate en plancha alta con las manos firmes justo debajo de tus hombros, dedos abiertos agarrando el suelo y escápulas estables. Estira las piernas apoyando las puntas de los pies al ancho de tus caderas, alinea talones, cadera y cabeza en una recta compacta y dirige la mirada justo delante de tus dedos.',
    step_summaries: [
      'Fijar plancha sobre las manos',
      'Lanzar primera rodilla al pecho',
      'Intercambiar piernas con agilidad',
      'Mantener cadera baja y quieta',
      'Sostener máxima cadencia limpia',
    ],
    execution_steps: [
      'Empuja el suelo con las palmas y conecta abdomen y glúteos para fijar los hombros exactamente sobre las muñecas antes de arrancar.',
      'Lleva la rodilla derecha con máxima rapidez hacia el pecho sin elevar la cadera ni empujar el tronco hacia atrás.',
      'Devuelve el pie derecho a la plancha al mismo instante en que lanzas la rodilla izquierda hacia el pecho en un cambio veloz sobre las puntas.',
      'Mantén el tronco estable como una tabla durante el intercambio continuo, evitando rebotes verticales en la pelvis o hundimiento lumbar.',
      'Sostén una cadencia ágil y silenciosa con respiración constante hasta detectar la primera caída de velocidad o descontrol del tronco.',
    ],
    breathing_and_tempo:
      'Respiración corta, rítmica y continua (por ejemplo, exhalación breve cada dos cambios de pierna) sin apnea. Velocidad alta, ligera y sostenida desde el inicio.',
    target_sensation:
      'Trabajo rápido e intenso en abdomen, flexores de cadera y cintura escapular, con pies ágiles que apenas rozan el suelo y espalda completamente estable.',
    common_mistakes: [
      {
        error: 'Subir los glúteos hacia el techo formando una V con la cadera.',
        correction:
          'Mantén los hombros justo sobre las muñecas y el abdomen firme para impedir que la pelvis se eleve.',
      },
      {
        error: 'Desplazar el peso hacia atrás alejando los hombros de las manos.',
        correction:
          'Sostén la mirada por delante de las yemas y empuja suavemente el cuerpo hacia delante sobre los apoyos.',
      },
      {
        error: 'Golpear fuerte los pies contra el suelo perdiendo la ligereza del cambio.',
        correction:
          'Apoya rápido y silencioso sobre los metatarsos; cuando el ritmo se vuelva lento y pesado, cierra el bloque.',
      },
    ],
    stop_signal:
      'Corta el bloque en el instante en que baje la velocidad del intercambio, la cadera empiece a rebotar arriba y abajo o aparezca sobrecarga lumbar o en muñecas.',
  },
  {
    exercise_id: 'leon-jackknives',
    starting_position:
      'Túmbate boca arriba sobre la esterilla totalmente extendido, con las piernas largas y juntas y los brazos estirados por detrás de la cabeza cerca de las orejas. Recoge suavemente las costillas acercando la zona lumbar al suelo, mantén la pelvis en ligera retroversión y dirige la mirada hacia el techo.',
    step_summaries: [
      'Activar tensión larga en suelo',
      'Iniciar cierre desde el abdomen',
      'Buscar puntas arriba en V',
      'Controlar apertura excéntrica',
      'Frenar abajo sin arquear lumbar',
      'Encadenar cierres sin inercia',
    ],
    execution_steps: [
      'Activa suavemente el abdomen profundo manteniendo piernas y brazos largos para asegurar que la espalda baja parte pegada al suelo.',
      'Exhala con firmeza cerrando el cuerpo como una navaja para elevar simultáneamente las piernas estiradas y la parte alta del tronco.',
      'Llega al punto más alto equilibrándote sobre los glúteos y llevando las manos hacia las puntas de los pies sin tirar del cuello ni encoger los hombros.',
      'Desciende de forma controlada desenrollando primero la zona lumbar hacia la esterilla mientras bajas piernas y brazos al unísono sin soltarte de golpe.',
      'Detén manos y talones a pocos centímetros del suelo (o con un roce ligero) conservando la zona lumbar pegada y sin dejar que la espalda se arquee.',
      'Inicia la siguiente subida únicamente desde la contracción abdominal limpia, sin dar latigazos con la cabeza ni lanzar los brazos con violencia.',
    ],
    breathing_and_tempo:
      'Exhala con potencia al plegarte arriba en «V» e inhala de forma controlada al abrir el cuerpo hacia el suelo. Subida decidida de 1 segundo y bajada excéntrica lenta de 2 segundos.',
    target_sensation:
      'Cierre integrado y profundo de toda la cadena anterior desde hombros hasta pies, sintiendo el abdomen proteger la zona lumbar en cada descenso.',
    common_mistakes: [
      {
        error: 'Arquear la zona lumbar despegándola del suelo cuando bajan las piernas.',
        correction:
          'Reduce ligeramente el descenso de las piernas o flexiona un poco las rodillas hasta mantener la lumbar siempre pegada.',
      },
      {
        error: 'Tirar de la cabeza hacia delante y lanzar los brazos por inercia.',
        correction:
          'Mantén los brazos en línea con el torso y dirige la mirada hacia los pies para trabajar desde el abdomen y no desde el cuello.',
      },
      {
        error: 'Dejarse caer a plomo sobre la esterilla perdiendo el control excéntrico.',
        correction:
          'Frena cada bajada vértebra a vértebra; si ya no puedes bajar despacio, el bloque ha concluido.',
      },
    ],
    stop_signal:
      'Detén el ejercicio en cuanto la zona lumbar se arquee al descender, necesites tirones bruscos para subir o aparezca tensión molesta en cuello o espalda baja.',
  },
  {
    exercise_id: 'leon-predator-sprint',
    starting_position:
      'En una recta despejada de hierba, tierra firme o pista y siempre en estado fresco al inicio del Evento Principal, adopta una salida atlética escalonada: pie delantero firme, talón trasero elevado, tronco inclinado unos 45° hacia delante, brazo contrario adelantado, espalda larga y mirada fija 10 metros por delante.',
    step_summaries: [
      'Aceleración progresiva inicial',
      'Erguir tronco a velocidad máxima',
      'Zancada reactiva y braceo firme',
      'Cortar en plenitud elástica',
      'Decelerar largo sin frenazo',
      'Caminar rápido y recuperar aire',
    ],
    execution_steps: [
      'Arranca empujando el suelo hacia atrás con pasos potentes, acelerando de manera progresiva durante los primeros 10 metros sin dar tirones bruscos en frío.',
      'Eleva gradualmente el pecho hasta adoptar una postura alta y erguida de velocidad máxima manteniendo hombros, mandíbula y cuello completamente sueltos.',
      'Corre con zancada reactiva apoyando el antepié brevemente bajo tu centro de gravedad y acompañando con un braceo firme y simétrico desde la cadera hasta la mejilla.',
      'Sostén tu velocidad máxima limpia únicamente durante unos segundos mientras sientas ligereza elástica, cortando antes de que aparezca rigidez o pesadez.',
      'Reduce el ritmo de forma suave y progresiva a lo largo de 10 a 15 metros con pasos más cortos, evitando cualquier frenazo seco que cargue isquiotibiales o rodillas.',
      'Transiciona directamente a caminar rápido inhalando profundo por la nariz y soltando largo por la boca hasta recuperar por completo el control respiratorio.',
    ],
    breathing_and_tempo:
      'Respiración libre y activa durante el sprint; al pasar a la caminata final, inhala profundo por la nariz y exhala largo por la boca. Esfuerzo breve (5–8 segundos a velocidad alta) siempre fresco.',
    target_sensation:
      'Propulsión horizontal eléctrica con apoyos breves y silenciosos que rebotan en el suelo, sensación de ligereza total y coordinación fluida entre piernas y brazos.',
    common_mistakes: [
      {
        error: 'Salir al 100 % desde el primer paso sin aceleración progresiva.',
        correction:
          'Construye la velocidad a lo largo de los primeros 10 metros para cargar isquiotibiales y tendones con seguridad.',
      },
      {
        error: 'Tensar hombros, apretar la mandíbula o frenar en seco al terminar.',
        correction:
          'Mantén cara y manos relajadas durante la carrera y reserva siempre una recta amplia para decelerar suavemente.',
      },
      {
        error: 'Forzar más metros cuando las piernas ya se sienten pesadas o lentas.',
        correction:
          'Este bloque estimula potencia neural fresca: al primer indicio de caída de velocidad, decelera y camina.',
      },
    ],
    stop_signal:
      'Decelera suavemente de inmediato al primer descenso de velocidad, apoyo ruidoso o pesado, pérdida de elasticidad o la mínima tirantez en isquiotibiales o gemelos.',
  },

  // ============================================================================
  // 4.2 Bloque Bebé / DNS (Desarrollo Motor y Estabilidad Primaria) — n.º 12 a 16
  // ============================================================================
  {
    exercise_id: 'dns-hard-rolling',
    starting_position:
      'Túmbate boca arriba sobre una superficie firme o esterilla. Estira las piernas por completo manteniéndolas juntas y completamente relajadas (como peso muerto). Extiende ambos brazos por encima de la cabeza en el suelo con las palmas mirándose entre sí y el cuello largo.',
    step_summaries: [
      'Mirar y despegar brazo',
      'Cruzar en diagonal con ojos',
      'Rodar pecho sin empujar',
      'Arrastre pasivo de cadera',
      'Regreso lento boca arriba',
      'Repetir y cambiar de lado',
    ],
    execution_steps: [
      'Fija la mirada en tu mano derecha y despega únicamente ese brazo unos centímetros del suelo manteniendo el resto del cuerpo inmóvil.',
      'Inicia el giro con los ojos y la cabeza hacia la izquierda mientras llevas el brazo derecho en diagonal por delante del pecho, buscando un punto en el suelo a tu lado izquierdo.',
      'Deja que el hombro derecho y las costillas sigan al brazo de forma lenta y continua; no empujes contra el suelo con el brazo izquierdo ni ayudes con las piernas.',
      'Mantén ambas piernas completamente pesadas e inertes hasta que la pura torsión del abdomen arrastre sola la cadera y las piernas al final del giro, quedando boca abajo.',
      'Para volver a boca arriba, eleva el mismo brazo derecho hacia atrás y arriba, síguelo con la mirada y deja que cabeza, hombro y tronco te devuelvan lentamente sin empujar con los pies.',
      'Completa 2 a 3 giros limpios de ida y vuelta por ese lado y cambia al brazo izquierdo para repetir de forma simétrica.',
    ],
    breathing_and_tempo:
      'Exhala despacio y de forma continua mientras cruzas el brazo para conectar el abdomen profundo; inhala al estabilizarte. Ritmo muy lento: 4–5 segundos por cada medio giro, cero inercia.',
    target_sensation:
      'Torsión limpia y profunda a lo largo del abdomen y las costillas (como escurrir una toalla) mientras las piernas permanecen completamente pesadas y sueltas.',
    common_mistakes: [
      {
        error: 'Clavar un talón en el suelo o flexionar una rodilla para impulsarte.',
        correction:
          'Relaja tobillos, gemelos y muslos por completo; si las piernas empujan, frena y reinicia más despacio.',
      },
      {
        error: 'Lanzar el brazo rápido para coger carrerilla y girar de golpe.',
        correction:
          'Reduce la velocidad a la mitad y guía siempre primero con la mirada y la cabeza antes de mover el tronco.',
      },
      {
        error: 'Contener la respiración y apretar el cuello durante el giro.',
        correction:
          'Suelta el aire de forma suave y constante mientras cruzas el brazo manteniendo la mandíbula relajada.',
      },
    ],
    stop_signal:
      'Detén el giro o baja el ritmo en cuanto necesites dar un tirón, contener el aire o empujar con las piernas para completar la vuelta.',
  },
  {
    exercise_id: 'dns-quadruped-rocking',
    starting_position:
      'Colócate a cuatro patas sobre una superficie cómoda con las palmas abiertas justo debajo de tus hombros y las rodillas justo debajo de tus caderas. Deja los empeines relajados en el suelo (o apoya las puntas si lo prefieres), alinea la columna neutra del coxis a la coronilla y fija la mirada suave hacia el suelo por delante de las manos.',
    step_summaries: [
      'Alinear mesa neutra firme',
      'Deslizar cadera atrás en control',
      'Frenar antes de redondear',
      'Respirar hacia cadera y lumbar',
      'Regresar delante sobre manos',
      'Encadenar vaivén al ritmo nasal',
    ],
    execution_steps: [
      'Reparte el peso por igual entre manos y rodillas, empuja suavemente el suelo para centrar las escápulas y activa una ligera presión abdominal en 360 grados.',
      'Exhala despacio y empuja el suelo con las manos para deslizar los glúteos hacia los talones manteniendo intactas las curvas naturales de la columna.',
      'Detén el retroceso en el instante exacto en que la pelvis alcanza su límite limpio, justo antes de que la espalda baja empiece a redondearse.',
      'Haz una breve pausa de un segundo en esa profundidad sintiendo cómo las caderas se pliegan suaves y la respiración ensancha la parte trasera de las costillas.',
      'Inhala por la nariz y regresa suavemente hacia delante hasta alinear los hombros sobre las muñecas, o unos centímetros por delante si tus muñecas están cómodas.',
      'Encadena el balanceo atrás y adelante de forma continua, silenciosa y sin tirones dejando que hombros y caderas ganen fluidez en cada ciclo.',
    ],
    breathing_and_tempo:
      'Exhala lento por la nariz al deslizar la cadera hacia atrás e inhala suave al volver hacia adelante. Ritmo pausado y sereno de 4–5 segundos por vaivén completo.',
    target_sensation:
      'Lubricación profunda y cómoda en el pliegue de las caderas, hombros centrados y sensación de columna neutra larga y completamente estable.',
    common_mistakes: [
      {
        error: 'Sentarse a la fuerza sobre los talones redondeando la espalda baja.',
        correction:
          'Acorta el recorrido trasero y frena en el punto exacto donde el sacro sigue alineado y plano.',
      },
      {
        error: 'Hundir el pecho entre los omóplatos o flexionar los codos al balancearte.',
        correction:
          'Mantén un empuje suave constante contra el suelo con brazos largos durante todo el vaivén.',
      },
      {
        error: 'Dejar colgar la cabeza o levantar demasiado la barbilla comprimiendo la nuca.',
        correction:
          'Conserva la mirada tranquila hacia el suelo por delante de los dedos para sostener la cabeza alineada.',
      },
    ],
    stop_signal:
      'Reduce la amplitud o pasa a la variante en antebrazos si la respiración deja de ser fluida, la lumbar se redondea o aparece molestia en muñecas o rodillas.',
  },
  {
    exercise_id: 'dns-leopard-crawl',
    starting_position:
      'Adopta posición de cuadrupedia sobre el suelo con las palmas planas justo debajo de tus hombros, dedos abiertos, rodillas justo debajo de tus caderas y las puntas de los pies apoyadas. Alarga la columna neutra como una mesa plana, conecta suavemente el abdomen en 360 grados y dirige la mirada hacia el suelo justo por delante de tus manos.',
    step_summaries: [
      'Despegar rodillas 2–3 cm',
      'Fijar espalda como mesa plana',
      'Paso corto mano der. y pie izq.',
      'Paso corto mano izq. y pie der.',
      'Encadenar avance y retroceso',
      'Modular ritmo sin perder plano',
    ],
    execution_steps: [
      'Presiona suavemente el suelo con manos y puntas de los pies para despegar ambas rodillas solo 2 o 3 centímetros manteniendo las espinillas paralelas al suelo.',
      'Estabiliza la columna como una mesa horizontal sin dejar caer la espalda baja ni subir la cadera, manteniendo las escápulas firmes y el cuello largo.',
      'Avanza al unísono la mano derecha y el pie izquierdo unos 10 a 15 centímetros aterrizando en silencio absoluto sin balancear la pelvis hacia los lados.',
      'Repite moviendo a la vez la mano izquierda y el pie derecho manteniendo exactamente la misma altura rasante de rodillas y la cadera nivelada.',
      'Encadena varios pasos limpios hacia adelante y, al llegar al límite de tu espacio, invierte el movimiento gateando hacia atrás con la misma coordinación diagonal.',
      'Adapta la cadencia a tu nivel (muy lenta en Nivel 1–2 o más ágil en Nivel 3), conservando siempre el control absoluto de hombros y tronco.',
    ],
    breathing_and_tempo:
      'Respiración nasal fluida y continua manteniendo suave presión intraabdominal, sin contener el aire. Ritmo silencioso y preciso: 1–2 segundos por paso en control o más vivo en Nivel 3.',
    target_sensation:
      'Estabilidad profunda y compacta en abdomen, cuádriceps y hombros, con la sensación de llevar un vaso de agua equilibrado sobre la espalda baja sin derramarlo.',
    common_mistakes: [
      {
        error: 'Elevar la cadera demasiado convirtiendo el gesto en un gateo del oso.',
        correction:
          'Mantén las rodillas rozando casi el suelo durante todo el trayecto y acorta la amplitud de los pasos.',
      },
      {
        error: 'Dar pasos largos que hacen oscilar la cadera de un lado a otro.',
        correction:
          'Reduce el avance a un palmo y apoya simultáneamente mano y pie contrarios con suavidad.',
      },
      {
        error: 'Hundir los hombros hacia las orejas o bloquear la respiración por esfuerzo.',
        correction:
          'Empuja activamente el suelo con las palmas y respira por la nariz a cada paso; si cede la mesa, detente.',
      },
    ],
    stop_signal:
      'Detén el gateo en cuanto las rodillas se eleven de forma involuntaria, la pelvis balancee lateralmente, se rompa el cruce contralateral o duelan las muñecas.',
  },
  {
    exercise_id: 'dns-deep-resting-squat',
    starting_position:
      'Colócate de pie con los pies ligeramente más anchos que tus caderas y las puntas abiertas unos 10–20°. Reparte el peso sobre toda la planta, mantén la espalda larga, los brazos relajados delante de ti para equilibrar el descenso y la mirada tranquila al horizonte.',
    step_summaries: [
      'Descender hasta el fondo total',
      'Ajustar apoyo si suben talones',
      'Abrir rodillas y alargar pecho',
      'Mecer peso de un tobillo a otro',
      'Respirar profundo al abdomen',
    ],
    execution_steps: [
      'Flexiona tobillos, rodillas y caderas despacio hasta llegar al fondo absoluto de la sentadilla acercando los glúteos hacia los talones con toda la planta apoyada.',
      'Si los talones se despegan al bajar, abre un poco más los pies, coloca una cuña baja bajo ambos talones o sujétate ligeramente a un poste o marco firme.',
      'Apoya suavemente los codos contra la cara interna de las rodillas para mantenerlas abiertas hacia los dedos y proyecta el esternón adelante alargando el cuello.',
      'Desplaza el peso muy despacio de un pie a otro explorando la movilidad de cada tobillo y cada cadera sin forzar ni despegar los talones.',
      'Permanece en la postura respirando profundo por la nariz hacia el abdomen y la espalda baja, permitiendo que la pelvis descienda cada vez más cómoda.',
    ],
    breathing_and_tempo:
      'Inhalación nasal profunda de 4 segundos expandiendo el vientre entre los muslos y exhalación larga de 6 segundos soltando tensión. Ritmo muy lento y meditativo.',
    target_sensation:
      'Descompresión amable en la zona lumbar, apertura progresiva en caderas y tobillos y sensación estable de reposo humano natural sobre pies enraizados.',
    common_mistakes: [
      {
        error: 'Quedarse de puntillas con los talones en el aire sobrecargando rodillas.',
        correction:
          'Coloca una cuña baja o libro fino bajo los talones, o sujétate con las manos a un marco estable hasta ganar movilidad.',
      },
      {
        error: 'Dejar que los arcos plantares y las rodillas se hundan hacia dentro.',
        correction:
          'Apoya el borde externo del pie con suavidad y utiliza una ligera presión de los codos hacia fuera contra las rodillas.',
      },
      {
        error: 'Mantener hombros y cuello tensos encogiendo el pecho hacia el suelo.',
        correction:
          'Relaja los hombros lejos de las orejas y suelta el aire largo para permitir que la columna se alargue.',
      },
    ],
    stop_signal:
      'Incorpórate despacio o reduce la profundidad si la respiración se vuelve forzada, notas hormigueo en los pies o aparece pinzamiento agudo en rodillas o ingles.',
  },
  {
    exercise_id: 'dns-active-sphinx',
    starting_position:
      'Túmbate boca abajo sobre una esterilla con las piernas largas y relajadas al ancho de tus caderas y los empeines apoyados. Coloca los codos exactamente debajo de los hombros con los antebrazos paralelos y las palmas abiertas en el suelo, alarga el cuello y lleva la mirada suave hacia delante.',
    step_summaries: [
      'Alinear codos bajo los hombros',
      'Empujar suelo y alejar orejas',
      'Traccionar antebrazos y pecho',
      'Alargar nuca con coronilla alta',
      'Girar cabeza lento a cada lado',
      'Respirar costillas contra suelo',
    ],
    execution_steps: [
      'Verifica que ambos codos descansan bajo tus hombros mientras las piernas, los glúteos y la zona lumbar permanecen largos y sin rigidez.',
      'Empuja suavemente el suelo hacia abajo con codos y antebrazos para elevar el tronco sin hundirte entre los hombros ni tensar los trapecios.',
      'Realiza una tracción isométrica suave tirando de los antebrazos hacia atrás sin moverlos para deslizar el esternón hacia delante y abrir la espalda alta.',
      'Alarga la parte posterior del cuello proyectando la coronilla en diagonal arriba y delante, sin sacar la barbilla ni comprimir las cervicales.',
      'Gira la cabeza despacio hacia un lado y hacia el otro mirando suavemente por encima de cada hombro mientras mantienes el pecho abierto y estable.',
      'Mantén respiraciones nasales profundas sintiendo cómo las costillas inferiores y el abdomen se expanden suavemente contra el suelo en cada inhalación.',
    ],
    breathing_and_tempo:
      'Inhala lento por la nariz en 4 segundos empujando suavemente las costillas inferiores contra el suelo; exhala en 5–6 segundos soltando tensión. Ritmo sereno y continuo.',
    target_sensation:
      'Apertura ligera y reconfortante en pecho y espalda dorsal, cintura escapular estable y respiración diafragmática profunda sin compresión lumbar.',
    common_mistakes: [
      {
        error: 'Hundirse pasivamente colgando el peso sobre los hombros hacia las orejas.',
        correction:
          'Mantén un empuje activo y amable hacia abajo con los antebrazos para conservar el cuello largo.',
      },
      {
        error: 'Comprimir la zona lumbar elevando demasiado el pecho o apretando glúteos.',
        correction:
          'Adelanta los codos unos centímetros hacia delante para reducir el ángulo y relaja los glúteos.',
      },
      {
        error: 'Echar la cabeza atrás mirando al techo y acortando la nuca.',
        correction:
          'Mantén la mirada suave al horizonte y piensa en crecer desde la coronilla.',
      },
    ],
    stop_signal:
      'Adelanta los codos o descansa con la frente sobre las manos si la respiración pierde calma o notas la mínima presión incómoda en zona lumbar o cervical.',
  },

  // ============================================================================
  // 4.3 Ejercicios Originales Ancestrales — n.º 17 a 20
  // ============================================================================
  {
    exercise_id: 'primal-predator-uncoil',
    starting_position:
      'Colócate de pie con los pies ligeramente más anchos que tus caderas y las puntas abiertas unos 10–15°. Desciende hasta tu sentadilla profunda más baja apoyando toda la planta y ambos talones en el suelo; si los talones se despegan, abre un poco más los pies o usa una cuña baja bajo ellos.',
    step_summaries: [
      'Apoyo izquierdo en sentadilla',
      'Apertura torácica derecha',
      'Apertura torácica izquierda',
      'Centrar peso y alargar pecho',
      'Triple extensión en Y arriba',
      'Bajar talones y volver abajo',
    ],
    execution_steps: [
      'Desde el fondo de la sentadilla profunda, apoya la palma izquierda (o las yemas) en el suelo por delante del pie izquierdo y usa ese brazo para mantener abierta la rodilla izquierda.',
      'Inhala y eleva el brazo derecho hacia el techo rotando el pecho y la espalda alta hacia la derecha mientras sigues la mano con la mirada; sostén 2 segundos en la apertura máxima.',
      'Baja la mano derecha al suelo por delante del pie derecho y repite la apertura torácica elevando ahora el brazo izquierdo durante 2 segundos sin subir la cadera ni cerrar las rodillas.',
      'Vuelve con ambas manos al centro, alarga la espalda sacando el pecho y reparte el peso de forma uniforme sobre ambos pies.',
      'Exhala e impúlsate hacia arriba extendiendo tobillos, rodillas y cadera en un gesto fluido, elevando ambos brazos en forma de «Y» sobre la cabeza y poniéndote de puntillas en máxima elongación.',
      'Apoya los talones con control y desciende suavemente de nuevo hasta el fondo de la sentadilla para enlazar la siguiente repetición.',
    ],
    breathing_and_tempo:
      'Inhala amplio al abrir cada brazo hacia el cielo y exhala al crecer en «Y» hacia arriba. Ritmo fluido y controlado: pausa clara de 2 segundos en cada rotación torácica y extensión completa sin brusquedad.',
    target_sensation:
      'Apertura clara de caderas y espalda alta en el fondo de la sentadilla, seguida de un estiramiento elástico continuo desde las puntas de los pies hasta las manos.',
    common_mistakes: [
      {
        error: 'Despegar los talones o dejar que las rodillas se desplomen hacia dentro al rotar.',
        correction:
          'Empuja suavemente el suelo con el borde externo del pie y haz palanca ligera con el brazo apoyado contra la cara interna de la rodilla.',
      },
      {
        error: 'Llevar solo el brazo atrás sin girar realmente el pecho ni la mirada.',
        correction:
          'Rota el esternón hacia el costado siguiendo tu mano con los ojos para movilizar la zona torácica sin forzar el hombro.',
      },
      {
        error: 'Arquear la zona lumbar al llegar arriba con los brazos en «Y».',
        correction:
          'Aprieta suavemente los glúteos y mantén las costillas recogidas mientras creces hacia el techo.',
      },
    ],
    stop_signal:
      'Corta o reduce la profundidad si la respiración pierde fluidez, se despegan los talones de forma incontrolada o notas pellizco en cadera o lumbar.',
  },
  {
    exercise_id: 'primal-stalkers-thread',
    starting_position:
      'Colócate de pie en un extremo despejado de tu espacio con los pies paralelos al ancho de las caderas, rodillas suaves, brazos relajados a los costados, espalda larga y mirada horizontal al frente lista para avanzar en zancadas amplias.',
    step_summaries: [
      'Zancada larga sin apoyar rodilla',
      'Apoyar manos dentro del pie',
      'Bajar codo interior al tobillo',
      'Estirar pierna frontal atrás',
      'Cargar peso en pie adelantado',
      'Avanzar sigiloso al otro lado',
    ],
    execution_steps: [
      'Da una zancada muy larga adelante descendiendo la cadera al máximo mientras mantienes la rodilla trasera despegada del suelo, la pierna posterior estirada y su glúteo activo.',
      'Apoya ambas manos firmes en el suelo por la cara interna del pie adelantado conservando toda la planta y el talón delanteros pegados al suelo.',
      'Exhala y acerca suavemente el codo interior hacia el tobillo adelantado durante un par de segundos para abrir con profundidad el flexor de cadera y el aductor.',
      'Inhala y empuja la cadera hacia atrás extendiendo casi por completo la pierna delantera mientras levantas la punta del pie hacia ti con la espalda larga.',
      'Desliza de nuevo el peso hacia delante cargando toda la planta del pie adelantado y eleva el torso con control desde la cadera.',
      'Impúlsate con firmeza y silencio desde la pierna frontal para enlazar la siguiente zancada larga con la pierna contraria avanzando con fluidez felina.',
    ],
    breathing_and_tempo:
      'Exhala lento al bajar el codo hacia el tobillo y al llevar la cadera atrás estirando la pierna; inhala en las transiciones de carga. Ritmo felino y fluido de 6–8 segundos por paso.',
    target_sensation:
      'Apertura profunda y activa en la ingle y flexor trasero, seguida de elongación limpia en el isquiotibial delantero y empuje unipodal estable al avanzar.',
    common_mistakes: [
      {
        error: 'Dejar caer pasivamente la rodilla trasera doblada perdiendo activación del glúteo.',
        correction:
          'Empuja el talón trasero hacia atrás y mantén la rodilla posterior estirada para estirar realmente el psoas.',
      },
      {
        error: 'Encorvar la espalda al llevar la cadera atrás para estirar la pierna delantera.',
        correction:
          'Mantén una ligera flexión en la rodilla frontal si hace falta para conservar el pecho largo y la columna neutra.',
      },
      {
        error: 'Despegar el talón del pie adelantado al bajar el codo interior.',
        correction:
          'Asegura toda la planta delantera en el suelo y abre suavemente la rodilla hacia fuera al descender.',
      },
    ],
    stop_signal:
      'Acorta la amplitud del paso o apoya brevemente la rodilla trasera si la respiración se entrecorta, pierdes estabilidad o notas tirón agudo en ingle o isquiotibial.',
  },
  {
    exercise_id: 'primal-pendulum-hang',
    starting_position:
      'Colócate bajo una barra firme o rama sólida y agárrala con agarre prono al ancho de tus hombros rodeando con los pulgares. Cuélgate con ambos brazos totalmente extendidos, piernas juntas y sueltas sin tocar el suelo, columna larga y mirada tranquila al frente.',
    step_summaries: [
      'Entrar en cuelgue pasivo largo',
      'Activar escápulas sin doblar',
      'Trasladar peso a brazo derecho',
      'Rotar pelvis y abrir costado',
      'Balancear hacia brazo izquierdo',
      'Frenar y bajar con control',
    ],
    execution_steps: [
      'Comienza unos segundos en cuelgue pasivo con los brazos totalmente estirados dejando que la gravedad alargue el torso y acerque suavemente los hombros a las orejas.',
      'Manteniendo siempre los codos rectos, tracciona suavemente de las escápulas hacia abajo (cuelgue activo) para centrar los hombros antes de moverte.',
      'Desplaza con suavidad el peso corporal hacia el brazo derecho permitiendo que cadera y piernas oscilen ligeramente como un péndulo controlado.',
      'Rota con calma la pelvis hacia un lado y hacia el otro estirando dorsales, oblicuos y toda la fascia lateral sin dar sacudidas.',
      'Traslada el peso de forma fluida hacia el brazo izquierdo y repite exactamente la misma oscilación suave y rotación pélvica hacia el lado contrario.',
      'Vuelve al centro, calma cualquier oscilación y desciende aterrizando suave sobre ambos pies antes de que las manos pierdan seguridad.',
    ],
    breathing_and_tempo:
      'Respiración nasal larga y fluida (inhala 3–4 segundos, exhala 4–5 segundos) acompañando el vaivén. Ritmo lento, pendular y totalmente controlado sin balanceos violentos.',
    target_sensation:
      'Espacio liberador en hombros y axilas, estiramiento profundo a lo largo de dorsales y costados y descompresión progresiva de toda la columna.',
    common_mistakes: [
      {
        error: 'Flexionar los codos o dar patadas bruscas con las piernas para oscilar.',
        correction:
          'Mantén los brazos completamente estirados y genera el péndulo solo trasladando el peso suavemente de un hombro al otro.',
      },
      {
        error: 'Aguantar la respiración mientras aprietas el agarre con tensión en el cuello.',
        correction:
          'Exhala largo durante cada rotación pélvica manteniendo la mandíbula relajada y el cuello suelto.',
      },
      {
        error: 'Esperar hasta que los dedos se abran de golpe cayendo desequilibrado.',
        correction:
          'Baja voluntariamente con los pies preparados en cuanto sientas fatiga clara en el agarre.',
      },
    ],
    stop_signal:
      'Baja con control de la barra en cuanto la respiración pierda calma, el agarre comience a abrirse o notes molestia aguda en la parte superior del hombro.',
  },
  {
    exercise_id: 'primal-crab-to-panther',
    starting_position:
      'Siéntate en el suelo con las rodillas flexionadas y las plantas de los pies firmes al ancho de tus caderas. Coloca las palmas detrás de tu espalda con los dedos apuntando atrás o ligeramente hacia fuera, abre el pecho alejando los hombros de las orejas, despega los glúteos unos centímetros en posición de cangrejo y mira al frente.',
    step_summaries: [
      'Activar cangrejo con pecho alto',
      'Abrir puente con brazo derecho',
      'Pivote suave hacia pantera',
      'Aterrizar en pantera sin ruido',
      'Dar dos pasos cortos adelante',
      'Girar y abrir lado izquierdo',
    ],
    execution_steps: [
      'Desde la posición baja de cangrejo, empuja firmemente el suelo con ambas manos y pies para estabilizar escápulas y caderas antes de iniciar el flujo.',
      'Eleva la cadera abriendo el pecho hacia el cielo mientras llevas el brazo derecho por encima de la cabeza en extensión profunda de hombro y cadera, mirando hacia tu mano apoyada.',
      'Recoge el brazo derecho, afirma el peso sobre mano izquierda y pie derecho y gira el cuerpo pasando la pierna izquierda por debajo hacia el suelo.',
      'Aterriza con silencio absoluto apoyando mano derecha y puntas de los pies en posición de Pantera (Leopardo) con las rodillas flotando a 2–3 centímetros del suelo.',
      'Da dos pasos cortos, sigilosos y contralaterales hacia adelante manteniendo la espalda plana como una mesa y la cadera completamente estable.',
      'Invierte el giro pasando la pierna derecha por debajo del cuerpo para aterrizar de nuevo en cangrejo y abrir el puente elevando ahora el brazo izquierdo.',
    ],
    breathing_and_tempo:
      'Inhala amplio al abrir el puente del cangrejo hacia el cielo y exhala al rotar hacia la pantera y dar los dos pasos. Ritmo fluido, silencioso y deliberado de 8–10 segundos por ciclo.',
    target_sensation:
      'Fluidez tridimensional continua que combina la apertura expansiva de pecho y cadera con la estabilidad compacta y felina de los cuatro apoyos rasantes.',
    common_mistakes: [
      {
        error: 'Dejar caer las rodillas con ruido al pasar del cangrejo a la pantera.',
        correction:
          'Empuja el suelo con la mano de pivote y frena el descenso del pie para flotar a pocos centímetros sin golpear.',
      },
      {
        error: 'Encoger el hombro de apoyo hacia la oreja durante el puente del cangrejo.',
        correction:
          'Presiona activamente el suelo con la palma de apoyo abriendo el pecho y manteniendo el cuello largo.',
      },
      {
        error: 'Subir demasiado las caderas al dar los dos pasos en pantera.',
        correction:
          'Conserva las espinillas paralelas al suelo y las rodillas rasantes durante ambos pasos antes de girar.',
      },
    ],
    stop_signal:
      'Detén la secuencia o simplifícala a Gateo de Leopardo cuando los aterrizajes suenen pesados, colapse el hombro de apoyo o aparezca incomodidad en muñecas.',
  },

  // ============================================================================
  // 4.4 Cierre Felino Integrado (Descompresión Post-Caza) — n.º 21 a 25
  // ============================================================================
  {
    exercise_id: 'feline-cat-cow-breath',
    starting_position:
      'Colócate a cuatro patas sobre la esterilla con las palmas abiertas justo debajo de tus hombros, rodillas justo debajo de tus caderas y empeines relajados en el suelo. Mantén la columna larga en posición neutra, el peso repartido con suavidad entre los cuatro apoyos y la mirada tranquila hacia el suelo.',
    step_summaries: [
      'Asentar cuadrupedia neutra',
      'Extender en vaca inhalando 4 s',
      'Abrir pecho sin tensar cuello',
      'Redondear en gato exhalando 6 s',
      'Soltar nuca y enlazar ciclo',
    ],
    execution_steps: [
      'Acomoda manos y rodillas repartiendo el peso por igual y suelta cualquier rigidez en mandíbula, hombros y espalda baja.',
      'Inhala despacio por la nariz durante 4 segundos basculando suavemente la pelvis hacia delante y extendiendo la columna vértebra a vértebra de abajo hacia arriba.',
      'Al completar la inhalación, abre el pecho hacia delante deslizando suavemente los omóplatos atrás y abajo mientras diriges la mirada al frente sin comprimir la nuca.',
      'Exhala lentamente durante 6 segundos metiendo primero el coxis hacia dentro, redondeando la espalda vértebra a vértebra y empujando el suelo para abrir entre escápulas.',
      'Al final de la exhalación deja colgar relajadamente la cabeza mirando hacia el ombligo y encadena sin pausas bruscas la siguiente inhalación.',
    ],
    breathing_and_tempo:
      'Cadencia parasimpática 4–6: inhala por la nariz durante 4 segundos en extensión (Vaca) y exhala lento durante 6 segundos en flexión (Gato). Ritmo continuo de 10 segundos por ciclo.',
    target_sensation:
      'Descompresión lenta y agradable vértebra a vértebra, alivio en la espalda baja y descenso progresivo de la frecuencia cardíaca y la tensión nerviosa.',
    common_mistakes: [
      {
        error: 'Mover toda la espalda rápido y en bloque sin seguir la respiración.',
        correction:
          'Deja que los 4 segundos de inhalación y 6 de exhalación guíen el movimiento empezando siempre desde la pelvis.',
      },
      {
        error: 'Mirar al techo quebrando las cervicales o forzar el arco lumbar.',
        correction:
          'Dirige la mirada solo suavemente al frente y concéntrate en abrir el centro del pecho.',
      },
      {
        error: 'Tensar hombros hacia las orejas o bloquear la mandíbula al redondear.',
        correction:
          'Empuja el suelo suavemente dejando el cuello largo y completamente suelto al final de cada exhalación.',
      },
    ],
    stop_signal:
      'Suaviza el arco o pasa a apoyo en antebrazos si la cadencia respiratoria 4–6 pierde calma o notas cualquier presión incómoda en muñecas, cuello o espalda baja.',
  },
  {
    exercise_id: 'feline-pec-lat-opener',
    starting_position:
      'Colócate de pie junto a un marco de puerta, esquina de pared o tronco de árbol con los pies al ancho de tus caderas y rodillas suaves. Apoya la palma y el antebrazo derechos verticalmente contra la superficie con el codo a la altura del hombro, el pecho erguido, el abdomen suavemente conectado y la mirada al frente.',
    step_summaries: [
      'Apoyar antebrazo a altura hombro',
      'Bajar hombro y alargar tronco',
      'Adelantar pie y girar el pecho',
      'Respirar 30 s en costillas altas',
      'Regresar despacio al centro',
      'Repetir simétrico lado izquierdo',
    ],
    execution_steps: [
      'Fija con firmeza la palma y todo el antebrazo derecho contra el marco o árbol manteniendo el codo alineado con el hombro (o ligeramente más alto para enfatizar el dorsal).',
      'Desciende conscientemente el hombro derecho lejos de la oreja y alarga la coronilla hacia arriba recogiendo ligeramente las costillas para no arquear la espalda baja.',
      'Da un pequeño paso adelante con el pie derecho y rota suavemente el pecho y la pelvis hacia la izquierda hasta notar una apertura profunda y cómoda en pectoral y axila.',
      'Sostén la apertura durante unos 30 segundos respirando largo hacia las costillas superiores y el pecho, permitiendo que la línea anterior ceda en cada exhalación.',
      'Gira despacio el torso de regreso al centro, recoge el pie adelantado y desciende el brazo con suavidad relajando el hombro.',
      'Coloca ahora el antebrazo izquierdo a la misma altura, adelanta el pie izquierdo y rota hacia la derecha manteniendo exactamente la misma duración y calma.',
    ],
    breathing_and_tempo:
      'Inhala lento por la nariz en 4 segundos expandiendo el pecho y las costillas altas; exhala en 6 segundos aflojando la tensión. Mantenimiento estático suave de 30 segundos por lado.',
    target_sensation:
      'Estiramiento amplio y liberador desde el esternón hasta el hombro y la axila, dejando la cintura escapular abierta sin hormigueo ni pellizco articular.',
    common_mistakes: [
      {
        error: 'Elevar el hombro apoyado hacia la oreja al iniciar la rotación.',
        correction:
          'Encaja primero el omóplato hacia abajo y gira el pecho solo hasta donde el hombro permanezca bajo y cómodo.',
      },
      {
        error: 'Rotar demasiado fuerte hasta provocar pinchazo anterior o hormigueo en dedos.',
        correction:
          'Retrocede un poco el giro para quedarte en un estiramiento amable y sostenido, nunca agresivo.',
      },
      {
        error: 'Arquear la zona lumbar empujando el abdomen hacia delante en vez de rotar el torso.',
        correction:
          'Mantén las costillas recogidas y gira el esternón suavemente hacia el lado contrario.',
      },
    ],
    stop_signal:
      'Reduce el ángulo de giro o baja ligeramente la altura del codo de inmediato si notas hormigueo en la mano, pellizco en el hombro o respiración tensa.',
  },
  {
    exercise_id: 'feline-knight-psoas-lunge',
    starting_position:
      'Adopta posición de caballero sobre una esterilla o césped apoyando la rodilla trasera en el suelo y adelantando el pie contrario al ancho de tu cadera formando un ángulo de 90 grados en rodilla y tobillo. Coloca el torso completamente vertical, brazos relajados a los costados o en las caderas y mirada horizontal al frente.',
    step_summaries: [
      'Alinear base estable de caballero',
      'Activar glúteo y bascular pelvis',
      'Avanzar cadera sin arquear',
      'Crecer vertical 30–45 segundos',
      'Respirar largo abriendo la ingle',
      'Volver suave y cambiar de pierna',
    ],
    execution_steps: [
      'Acomoda los pies como en dos raíles paralelos (no en una línea estrecha) para tener estabilidad completa con la rodilla trasera sobre una superficie cómoda.',
      'Contrae firmemente el glúteo de la pierna trasera metiendo suavemente el coxis hacia dentro para neutralizar la zona lumbar y preactivar el estiramiento del psoas.',
      'Manteniendo ese glúteo activo y las costillas conectadas, avanza toda la cadera unos centímetros hacia delante en bloque hasta notar apertura clara en la ingle trasera.',
      'Sostén la postura erguida entre 30 y 45 segundos con los hombros sueltos; si lo deseas, eleva suavemente el brazo del mismo lado de la rodilla apoyada para alargar más la cadena.',
      'Respira profundo por la nariz dejando que cada exhalación larga relaje la parte frontal de la cadera sin perder la neutralidad de la espalda baja.',
      'Retrocede la cadera con suavidad, cambia la rodilla apoyada en el suelo y repite de forma completamente simétrica con la pierna contraria.',
    ],
    breathing_and_tempo:
      'Inhala lento por la nariz en 4 segundos alargando la columna y exhala profundo en 6 segundos soltando la cadera. Sostén 30–45 segundos continuos por cada lado sin rebotes.',
    target_sensation:
      'Elongación profunda, limpia y focalizada en la cara anterior de la cadera y el muslo trasero, con la zona lumbar completamente neutra y descansada.',
    common_mistakes: [
      {
        error: 'Llevar la cadera muy adelante dejando que la espalda baja se arquee en exceso.',
        correction:
          'Aprieta primero el glúteo trasero basculando la pelvis y avanza menos recorrido: sentirás el psoas mucho más limpio.',
      },
      {
        error: 'Inclinar el pecho hacia la rodilla delantera cerrando la postura.',
        correction:
          'Alarga la coronilla hacia el techo manteniendo los hombros apilados exactamente encima de la pelvis.',
      },
      {
        error: 'Alinear ambos pies en una misma línea perdiendo el equilibrio lateral.',
        correction:
          'Desplaza el pie delantero unos centímetros hacia fuera para asegurar una base amplia y estable.',
      },
    ],
    stop_signal:
      'Retrocede unos centímetros o añade acolchado bajo la rodilla si notas compresión lumbar, molestia en la rótula o dificultad para respirar lento y fluido.',
  },
  {
    exercise_id: 'feline-crossed-posterior-fold',
    starting_position:
      'Colócate de pie erguido con los hombros sueltos y los brazos relajados a los costados. Cruza el pie derecho por detrás del izquierdo apoyando ambos bordes externos y toda la planta firme en el suelo, mantén la rodilla delantera ligeramente desbloqueada y la mirada al frente.',
    step_summaries: [
      'Cruzar un pie detrás del otro',
      'Alargar espalda e iniciar bisagra',
      'Dejar colgar cabeza y brazos',
      'Respirar 30 s en cadena posterior',
      'Desenrollar vértebra a vértebra',
      'Descruzar y repetir lado opuesto',
    ],
    execution_steps: [
      'Reparte el peso por igual entre ambos pies cruzados asegurándote de mantener una base cómoda y firme sin tensar los dedos del pie.',
      'Inhala alargando la columna hacia arriba y, al exhalar, inclina el torso hacia delante desde las caderas manteniendo la espalda larga al inicio del plegado.',
      'Deja que el peso de la gravedad lleve tu pecho hacia los muslos soltando por completo cabeza, cuello, mandíbula y brazos hacia las espinillas o el suelo.',
      'Sostén el plegado durante unos 30 segundos respirando profundo por la nariz y sintiendo cómo cada exhalación libera isquiotibiales, gemelo y costado de la cadera trasera.',
      'Flexiona suavemente ambas rodillas, presiona el suelo con ambos pies y desenrolla la columna muy despacio vértebra a vértebra hasta quedar de pie.',
      'Descruza las piernas con calma, coloca ahora el pie izquierdo por detrás del derecho y repite exactamente el mismo plegado y subida lenta.',
    ],
    breathing_and_tempo:
      'Inhalación nasal amplia de 4 segundos hacia la espalda y exhalación larga de 6 segundos soltando peso hacia el suelo. Mantener unos 30 segundos por lado sin tirones ni rebotes.',
    target_sensation:
      'Descarga profunda y progresiva desde el talón trasero hasta la cadera lateral y toda la espalda, con cuello y hombros completamente ligeros.',
    common_mistakes: [
      {
        error: 'Bloquear con rigidez la rodilla delantera sobrecargando la zona posterior.',
        correction:
          'Conserva una microflexión amable en la rodilla adelantada para que el estiramiento sea elástico y seguro.',
      },
      {
        error: 'Tirar con fuerza hacia abajo intentando llegar al suelo con las manos.',
        correction:
          'No fuerces el alcance: apoya las manos suavemente en muslos o espinillas y deja trabajar a la gravedad y al aire.',
      },
      {
        error: 'Incorporarse de golpe al terminar provocando sensación de mareo.',
        correction:
          'Dobla ligeramente las rodillas y sube siempre lento vértebra a vértebra levantando la cabeza al final.',
      },
    ],
    stop_signal:
      'Flexiona más las rodillas o sube despacio si la respiración pierde soltura, notas tirón eléctrico detrás de la rodilla o aparece ligero mareo.',
  },
  {
    exercise_id: 'feline-active-child-pose',
    starting_position:
      'Arrodíllate sobre la esterilla juntando suavemente los dedos gordos de los pies por detrás y separando las rodillas al ancho cómodo de tus caderas. Deja descender los glúteos hacia los talones, alarga la espalda hacia delante con las palmas sobre el suelo y dirige la mirada hacia abajo.',
    step_summaries: [
      'Abrir rodillas y bajar a talones',
      'Caminar lejos con las yemas',
      'Apoyar frente y soltar cuello',
      'Ejecutar 8 respiraciones 4–8',
      'Recoger manos y cerrar en calma',
    ],
    execution_steps: [
      'Asienta con suavidad la pelvis hacia los talones dejando espacio cómodo entre los muslos para que el abdomen respire sin opresión.',
      'Camina hacia adelante con las yemas de los dedos todo lo lejos que te resulte agradable, alargando dorsales, axilas y ambos costados del tronco.',
      'Apoya suavemente la frente en el suelo (o sobre un cojín o tus antebrazos) soltando por completo la mandíbula y alejando los hombros de las orejas.',
      'Completa 8 respiraciones nasales lentas: inhala durante 4 segundos expandiendo la espalda baja y las costillas posteriores, y exhala durante 8 segundos derritiendo todo el peso hacia el suelo.',
      'Al terminar la octava exhalación, camina lentamente con las manos de vuelta hacia las rodillas e incorpórate despacio manteniendo la calma adquirida.',
    ],
    breathing_and_tempo:
      'Cadencia parasimpática profunda 4–8: inhala por la nariz 4 segundos hacia la zona lumbar y exhala sin prisa durante 8 segundos completos. Ritmo de unos 12 segundos por respiración (8 ciclos).',
    target_sensation:
      'Descompresión honda en la columna lumbar, estiramiento largo y amable bajo las axilas y bajada clara de pulsaciones y tensión corporal.',
    common_mistakes: [
      {
        error: 'Acortar la exhalación soltando el aire demasiado deprisa.',
        correction:
          'Alarga conscientemente la salida suave del aire por la nariz contando hasta 8 para activar el sistema parasimpático.',
      },
      {
        error: 'Encoger los hombros hacia las orejas tensando el cuello al estirar los brazos.',
        correction:
          'Ensancha los omóplatos hacia fuera y apoya los antebrazos con suavidad si notas tensión cervical.',
      },
      {
        error: 'Aguantar presión incómoda en rodillas o empeines rígidos.',
        correction:
          'Coloca una toalla enrollada detrás de las rodillas o bajo los tobillos para descansar sin molestia articular.',
      },
    ],
    stop_signal:
      'Acolcha rodillas y tobillos o pasa a tumbarte boca arriba si notas molestia en rodillas, presión incómoda en empeines o sensación de falta de aire en el ritmo 4–8.',
  },

  // ============================================================================
  // 4.5 Bloque Elástico, Espiral y Ancestral — n.º 26 a 30
  // ============================================================================
  {
    exercise_id: 'elastic-adumu-jumps',
    starting_position:
      'Colócate de pie completamente erguido, pies al ancho de tus caderas apuntando al frente, rodillas casi estiradas (microflexión mínima) y tronco vertical. Deja los brazos completamente sueltos a los costados, hombros relajados y mirada fija al horizonte.',
    step_summaries: [
      'Alinear eje y coronilla',
      'Despegue reactivo de tobillos',
      'Eje recto y puntas activas',
      'Aterrizaje mudo en metatarsos',
      'Rebote elástico continuo',
    ],
    execution_steps: [
      'Activa suavemente el abdomen y alarga la coronilla hacia arriba sin encoger los hombros ni inclinar el torso hacia delante.',
      'Despega verticalmente impulsándote únicamente con el muelle de tus tobillos y la planta de los pies, sin doblar profundamente las rodillas ni balancear los brazos.',
      'En el aire mantén el cuerpo recto como un eje vertical y recoge ligeramente las puntas de los pies hacia arriba para preparar el aterrizaje.',
      'Aterriza en completo silencio sobre la parte delantera del pie (metatarsos), evitando que los talones golpeen el suelo.',
      'Aprovecha el contacto breve y reactivo contra el suelo para encadenar el siguiente rebote vertical manteniendo la misma ligereza y postura erguida.',
    ],
    breathing_and_tempo:
      'Respiración nasal rítmica y ligera sin contener el aire. Ritmo vivo, elástico y silencioso con contacto mínimo en el suelo; ejecutar siempre al inicio del Evento Principal en estado fresco.',
    target_sensation:
      'Sensación de muelle reactivo en el arco plantar, el tendón de Aquiles y los gemelos, con aterrizajes casi inaudibles y el tronco ligero sin carga lumbar.',
    common_mistakes: [
      {
        error: 'Flexionar mucho las rodillas o balancear los brazos como en un salto de sentadilla.',
        correction:
          'Deja los brazos quietos junto al cuerpo y mantén las rodillas casi extendidas: todo el impulso nace del tobillo y el pie.',
      },
      {
        error: 'Caer pesado dejando que el talón choque con fuerza contra el suelo.',
        correction:
          'Reduce ligeramente la altura del bote y concéntrate en aterrizar en silencio absoluto sobre los metatarsos.',
      },
      {
        error: 'Seguir saltando cuando los gemelos queman o el rebote pierde elasticidad.',
        correction:
          'Este bloque entrena frescura tendinosa, no fatiga: en cuanto el apoyo suene pesado, termina el bloque.',
      },
    ],
    stop_signal:
      'Corta al instante en el primer bote en que el aterrizaje suene pesado, el talón golpee el suelo, baje la altura o notes pesadez en gemelos y tobillos.',
  },
  {
    exercise_id: 'primal-kinetic-whip',
    starting_position:
      'Colócate de pie con los pies ligeramente más anchos que tus caderas y paralelos, rodillas suaves y elásticas, pelvis centrada y columna vertical larga. Deja ambos brazos completamente sueltos y pesados a los costados como cuerdas, mandíbula y hombros relajados y mirada tranquila al horizonte.',
    step_summaries: [
      'Soltar brazos como cuerdas',
      'Iniciar giro desde pie derecho',
      'Transmitir onda a tronco y brazos',
      'Invertir látigo desde pie izq.',
      'Acompañar suave con la mirada',
      'Alternar cadencias en espiral',
    ],
    execution_steps: [
      'Verifica que hombros, codos y muñecas cuelgan sin ninguna tensión mientras tus pies sienten un apoyo firme y elástico sobre el suelo.',
      'Inicia la espiral desde el pie derecho pivotando el talón derecho hacia fuera y transfiriendo el peso con suavidad hacia la pierna izquierda.',
      'Deja que el giro de la pelvis arrastre secuencialmente costillas y hombros para que los brazos envuelvan el cuerpo por pura inercia tocando suavemente cintura y espalda.',
      'Invierte el movimiento desde el pie izquierdo pivotando el talón izquierdo hacia fuera para devolver la onda espiral de abajo hacia arriba hacia el lado derecho.',
      'Permite que la cabeza y la mirada acompañen con naturalidad el giro del pecho hacia cada costado sin dar tirones bruscos con el cuello.',
      'Encadena giros continuos combinando ciclos lentos y amplios con fases más ágiles, reduciendo poco a poco la amplitud al cerrar hasta volver al centro.',
    ],
    breathing_and_tempo:
      'Respiración nasal libre y fluida acompañando cada ida y vuelta (exhalación suave en cada extremo del giro). Ritmo continuo y elástico de 2–3 segundos por ciclo completo.',
    target_sensation:
      'Energía espiral que asciende fluida desde los pies hasta los hombros mientras los brazos vuelan pesados y sueltos, dejando la columna cálida y elástica.',
    common_mistakes: [
      {
        error: 'Dejar el pie trasero pegado al suelo retorciendo la rodilla al girar.',
        correction:
          'Despega y pivota siempre el talón trasero sobre la punta del pie en cada rotación para liberar la rodilla.',
      },
      {
        error: 'Mover los brazos con fuerza muscular en vez de dejarlos arrastrar por la cadera.',
        correction:
          'Relaja por completo hombros y manos: el motor único del movimiento está en tus pies y tu pelvis.',
      },
      {
        error: 'Girar el cuello más rápido que el pecho provocando sensación de mareo.',
        correction:
          'Deja que la mirada viaje alineada con el esternón o fíjala suavemente al frente si eres sensible al giro.',
      },
    ],
    stop_signal:
      'Reduce suavemente la velocidad y detén la espiral si la respiración se vuelve irregular, aparece leve mareo o notas torsión incómoda en rodilla o espalda baja.',
  },
  {
    exercise_id: 'primal-single-leg-scan',
    starting_position:
      'Colócate descalzo sobre suelo firme, césped o tierra con ambos pies paralelos y postura alta. Traslada todo el peso a una pierna formando un trípode firme entre talón, base del dedo gordo y base del dedo pequeño, desbloquea mínimamente la rodilla de apoyo, nivela la pelvis, suelta los brazos a los lados para equilibrar y fija la mirada en un punto estable al frente.',
    step_summaries: [
      'Enraizar trípode del pie',
      'Nivelar pelvis y fijar mirada',
      'Alcance frontal como brújula',
      'Alcance lateral en control',
      'Alcance trasero en bisagra',
      'Completar 60 s y cambiar pie',
    ],
    execution_steps: [
      'Siente el contacto amplio del trípode plantar en el pie de apoyo manteniendo los dedos largos y relajados sin agarrotarlos contra el suelo.',
      'Activa suavemente el glúteo lateral de la pierna de apoyo para conservar ambas caderas a la misma altura y mantén la rodilla alineada sobre el pie.',
      'Sin descargar el peso, extiende despacio la pierna libre hacia delante buscando un punto imaginario cercano al suelo mientras mantienes el torso erguido.',
      'Recoge la pierna libre por el centro y llévala lentamente hacia el lateral evitando que la rodilla de apoyo se hunda hacia dentro o que el arco plantar colapse.',
      'Vuelve a pasar por el eje y extiende la pierna libre hacia atrás inclinando suavemente el torso adelante como contrapeso largo desde la cadera.',
      'Encadena recorridos fluidos de brújula durante 60 segundos con máxima estabilidad y cambia después con calma a la pierna opuesta para trabajar de forma simétrica.',
    ],
    breathing_and_tempo:
      'Respiración nasal pausada y continua durante todo el equilibrio, evitando contener el aire en los microajustes. Ritmo lento y consciente: 2–3 segundos por cada dirección.',
    target_sensation:
      'Microajustes vivos y precisos en el arco del pie y el tobillo combinados con una activación firme y sostenida en el glúteo lateral de la pierna de apoyo.',
    common_mistakes: [
      {
        error: 'Clavar y encoger los dedos del pie de apoyo como garra contra el suelo.',
        correction:
          'Estira los dedos relajados y reparte el apoyo firme entre el talón y las dos almohadillas del antepié.',
      },
      {
        error: 'Dejar caer la cadera del lado libre o desplomar la rodilla de apoyo hacia dentro.',
        correction:
          'Empuja suavemente el suelo con la pierna firme y activa el glúteo medio manteniendo el cinturón horizontal.',
      },
      {
        error: 'Descargar el peso corporal en la pierna libre al buscar los puntos de la brújula.',
        correction:
          'Roza únicamente el aire o toca el suelo como una pluma manteniendo siempre el peso en el pie de apoyo.',
      },
    ],
    stop_signal:
      'Apoya un instante el pie libre para reajustar o cambia de pierna si el arco plantar colapsa repetidamente, pierdes la nivelación pélvica o aparece calambre en pie o tobillo.',
  },
  {
    exercise_id: 'primal-offset-carry',
    starting_position:
      'Colócate de pie junto a tu carga cotidiana (mochila cargada, garrafa, piedra o bolsa firme). Flexiona caderas y rodillas con espalda neutra para recogerla y sujetarla con seguridad en una sola mano junto al muslo o abrazada a un costado; incorpórate alto, nivela ambos hombros, conecta costillas con pelvis y fija la mirada al horizonte.',
    step_summaries: [
      'Recoger carga con espalda neutra',
      'Nivelar hombros y apilar tronco',
      'Caminar erguido a paso natural',
      'Fijar oblicuos contra inclinación',
      'Bajar carga y cambiar de lado',
      'Completar vuelta en simetría',
    ],
    execution_steps: [
      'Asegura un agarre firme o abrazo estable sobre el objeto evitando encoger el hombro cargado hacia la oreja antes de empezar a caminar.',
      'Alarga la coronilla hacia arriba y nivela ambos hombros en el mismo plano horizontal mientras el brazo libre queda ligeramente separado como contrapeso natural.',
      'Camina hacia delante a paso natural y fluido manteniendo toda la columna vertical, como si desde fuera nadie pudiera distinguir en qué lado llevas la carga.',
      'Activa con firmeza los oblicuos del costado contrario al peso para impedir que el tronco se incline hacia la carga o compense hacia el lado opuesto.',
      'Al alcanzar la mitad del tiempo, detente con control y deposita la carga flexionando caderas y rodillas (o transfiérela con seguridad) para pasarla al otro lado.',
      'Completa la segunda mitad caminando exactamente con la misma postura erguida, respiración nasal calma y agarre sólido hasta depositar la carga en el suelo con técnica limpia.',
    ],
    breathing_and_tempo:
      'Respiración nasal continua y controlada manteniendo presión abdominal estable en 360 grados mientras marchas. Paso natural, firme y constante repartido en dos mitades exactas por lado.',
    target_sensation:
      'Trabajo sólido y estable en los oblicuos del lado libre, agarre fuerte, hombros centrados y marcha fluida sin ninguna sobrecarga en la espalda baja.',
    common_mistakes: [
      {
        error: 'Inclinarse lateralmente hacia la carga o doblar el tronco hacia el lado contrario.',
        correction:
          'Imagina una línea vertical perfecta desde la coronilla a la pelvis y mantén ambos hombros al mismo nivel.',
      },
      {
        error: 'Caminar con pasos cortos y rígidos aguantando la respiración.',
        correction:
          'Mantén una zancada natural y suelta coordinada con respiraciones nasales fluidas en cada tramo.',
      },
      {
        error: 'Encorvar la espalda al levantar o dejar la carga en el cambio de lado.',
        correction:
          'Usa siempre una bisagra limpia de cadera y flexión de rodillas tanto al recoger como al soltar el objeto.',
      },
    ],
    stop_signal:
      'Deposita la carga con control en el suelo en cuanto el hombro cargado se hunda, el tronco se incline de lado, ceda el agarre o notes molestia en la espalda baja.',
  },
  {
    exercise_id: 'primal-spine-wave',
    starting_position:
      'Colócate de pie con los pies paralelos al ancho de tus caderas (o frente a una pared a distancia de brazo con las yemas apoyadas muy suaves como guía). Desbloquea ligeramente las rodillas, deja caer los brazos relajados a los costados, alarga la columna neutra y fija la mirada tranquila al frente.',
    step_summaries: [
      'Enraizar pies y soltar rodillas',
      'Iniciar ola desde pelvis delante',
      'Subir onda por abdomen y pecho',
      'Coronar arriba con cuello suave',
      'Invertir ola de cabeza a pelvis',
      'Fluir suavizando zonas rígidas',
    ],
    execution_steps: [
      'Siente el peso repartido sobre toda la planta de ambos pies y libera cualquier tensión en rodillas, mandíbula y hombros antes de comenzar.',
      'Empuja suavemente las rodillas y la pelvis hacia delante manteniendo los talones firmes en el suelo para iniciar la onda desde la base.',
      'Transmite el movimiento hacia arriba como una ola continua pasando sucesivamente por el abdomen, el pecho que se proyecta adelante y los hombros que se abren atrás.',
      'Deja que la barbilla y la mirada acompañen al final extendiendo con suavidad la espalda alta y el cuello sin comprimir la nuca ni quebrar la zona lumbar.',
      'Invierte inmediatamente la onda desde arriba: recoge suave la barbilla hacia el pecho, redondea la dorsal, mete las costillas y lleva la pelvis hacia atrás con rodillas blandas.',
      'Encadena olas ascendentes y descendentes de manera fluida y respirada, frenando ligeramente al pasar por cualquier tramo rígido para devolverle elasticidad.',
    ],
    breathing_and_tempo:
      'Inhala suave mientras la ola sube abriendo el pecho y exhala lento mientras desciende redondeando la espalda. Ritmo fluido, continuo y respirado de 4–5 segundos por ola completa.',
    target_sensation:
      'Onda líquida y segmentada que recorre toda la columna integrada con tobillos, rodillas y caderas, dejando la espalda cálida, suelta y sin bloqueos.',
    common_mistakes: [
      {
        error: 'Mover todo el tronco en un solo bloque rígido sin articular por segmentos.',
        correction:
          'Reduce la velocidad a la mitad y diferencia conscientemente el orden: pelvis, abdomen, pecho y cabeza.',
      },
      {
        error: 'Forzar una extensión brusca quebrando la lumbar o echando atrás la cabeza.',
        correction:
          'Haz olas más pequeñas y suaves priorizando la movilidad de la espalda media sobre la amplitud extrema.',
      },
      {
        error: 'Despegar los talones o encoger los hombros hacia las orejas al abrir el pecho.',
        correction:
          'Mantén los pies enraizados en el suelo y los brazos pesados y sueltos a los lados en todo momento.',
      },
    ],
    stop_signal:
      'Reduce la amplitud de la onda o detén el movimiento si la respiración pierde calma, notas ligero mareo cervical o aparece pinzamiento en algún segmento vertebral.',
  },
] as const
