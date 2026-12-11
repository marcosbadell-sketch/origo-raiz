import type { ExerciseExecutionGuide } from './types'

/**
 * Guías técnicas paso a paso para los 20 ejercicios de `src/data/catalog/baseContrologyMobility.ts`:
 * - 4.8 Contrología Orgánica (suelo sin máquinas): 6 ejercicios
 * - 4.9 Bloque Maestro de Flexibilidad Activa y Movilidad: 14 ejercicios
 */
export const BASE_CONTROLOGY_MOBILITY_EXECUTION_GUIDES: readonly ExerciseExecutionGuide[] =
  [
    // =========================================================================
    // 4.8 Contrología Orgánica (Suelo sin máquinas) — 6 ejercicios
    // =========================================================================
    {
      exercise_id: 'contrology-standing-rolldown',
      starting_position:
        'Colócate de pie con los pies paralelos al ancho de tus caderas y el peso repartido entre talón y base de los dedos. Desbloquea ligeramente las rodillas, deja caer los brazos relajados a los costados, alarga la coronilla hacia el techo y mantén la mirada al frente.',
      step_summaries: [
        'Crece en vertical e inhala',
        'Enrolla vértebra a vértebra',
        'Camina con manos a plancha',
        'Estabiliza plancha 2 segundos',
        'Vuelve con manos a los pies',
        'Desenrolla hasta quedar erguido',
      ],
      execution_steps: [
        'Inhala profundo expandiendo las costillas hacia los lados mientras creces en vertical sin elevar los hombros hacia las orejas.',
        'Al exhalar, lleva primero la barbilla hacia el pecho y enrolla tu columna despacio vértebra por vértebra (cervicales, dorsales y finalmente lumbares), dejando colgar cabeza y brazos; flexiona suavemente las rodillas si notas tensión detrás de los muslos.',
        'Cuando las manos toquen el suelo por delante de tus pies, camina hacia adelante en 3 o 4 apoyos firmes de manos hasta formar una plancha alta larga.',
        'En la plancha, alinea manos bajo los hombros, empuja suavemente el suelo para estabilizar las escápulas, activa glúteos y abdomen evitando que la cadera caiga y sostén 2 segundos con el cuello largo.',
        'Inhala, eleva la cadera hacia atrás y camina con las manos de vuelta hacia los pies recuperando el apoyo equilibrado sobre toda la planta.',
        'Exhala empujando el suelo con los pies y desenrolla la columna muy despacio vértebra a vértebra desde la pelvis hasta la cabeza, devolviendo la mirada al frente al final.',
      ],
      breathing_and_tempo:
        'Inhala arriba para alargar, exhala en la bajada vértebra a vértebra, inhala en la pausa de plancha y exhala al desenrollar subiendo. Ritmo pausado y fluido: unos 8–10 segundos por ciclo completo.',
      target_sensation:
        'Sensación de crear espacio entre cada vértebra, estiramiento suave de toda la cadena posterior y conexión firme de escápulas y abdomen en la plancha sin presión lumbar.',
      common_mistakes: [
        {
          error:
            'Bajar con la espalda rígida en bloque doblando únicamente desde la cadera.',
          correction:
            'Imagina que despegas tu espalda de una pared empezando por la cabeza, luego los hombros y después la espalda media.',
        },
        {
          error:
            'Hundir la zona lumbar o encoger los hombros al llegar a la plancha alta.',
          correction:
            'Activa glúteos y abdomen antes de detenerte en la plancha y empuja el suelo separando las escápulas con suavidad.',
        },
        {
          error:
            'Bloquear las rodillas en hiperextensión cuando los isquiotibiales están tirantes.',
          correction:
            'Flexiona ligeramente las rodillas lo necesario para apoyar las palmas sin tirar de la espalda baja.',
        },
      ],
      stop_signal:
        'Reduce el recorrido o detén el bloque si la respiración pierde fluidez, aparece ligero mareo al subir o notas tensión aguda en lumbar o muñecas.',
    },
    {
      exercise_id: 'contrology-shoulder-bridge',
      starting_position:
        'Túmbate boca arriba sobre una esterilla firme con las rodillas flexionadas y los pies paralelos y planos al ancho de las caderas, a un palmo de los glúteos. Apoya la pelvis en neutro con la columna larga, extiende los brazos a los costados presionando suavemente el suelo con las palmas, aleja los hombros de las orejas y dirige la mirada al techo.',
      step_summaries: [
        'Ancla brazos e inhala profundo',
        'Articula pelvis y sube al puente',
        'Nivela caderas y afirma un pie',
        'Extiende pierna en línea 2 s',
        'Apoya pie y extiende la otra',
        'Baja vértebra a vértebra al sacro',
      ],
      execution_steps: [
        'Inhala expandiendo las costillas laterales mientras afirmas toda la planta de ambos pies y la parte posterior de los brazos contra el suelo sin tensar la nuca.',
        'Al exhalar, bascula suavemente la pelvis apoyando la lumbar y despega la columna vértebra a vértebra (sacro, lumbares y dorsales bajas) hasta trazar una línea diagonal larga desde rodillas hasta hombros.',
        'En la cima del puente, activa glúteos y abdomen manteniendo las costillas conectadas para no arquear la espalda baja, y afirma el pie izquierdo contra el suelo para bloquear la pelvis.',
        'Inhala y extiende la pierna derecha hacia delante exactamente en línea con el muslo izquierdo, alargando desde la cadera hasta la punta del pie durante 2 segundos sin dejar caer la cadera derecha.',
        'Exhala apoyando el pie derecho de vuelta con suavidad, reequilibra ambos lados de la pelvis y repite la extensión larga con la pierna izquierda durante 2 segundos antes de volver a apoyar.',
        'Inhala arriba y exhala descendiendo lentamente vértebra a vértebra —primero dorsales, luego lumbares y al final el sacro— hasta recuperar la pelvis neutra y enlazar el siguiente ciclo.',
      ],
      breathing_and_tempo:
        'Inhala para preparar, exhala al despegar vértebra a vértebra, inhala al extender cada pierna sosteniendo 2 segundos y exhala al bajar despacio. Ritmo pausado: 10–12 segundos por ciclo bilateral.',
      target_sensation:
        'Descompresión progresiva de la espalda baja, trabajo firme y uniforme en glúteos e isquiotibiales y sensación de pelvis estable como una bandeja nivelada sin carga cervical.',
      common_mistakes: [
        {
          error:
            'Elevar la cadera en bloque empujando las costillas al techo y arqueando la lumbar.',
          correction:
            'Inicia la subida basculando primero la pelvis y mantén las costillas bajas alineadas con las caderas en todo momento.',
        },
        {
          error:
            'Dejar caer un lado de la pelvis en cuanto despegas la pierna extendida del suelo.',
          correction:
            'Presiona activamente el suelo con el pie de apoyo y los brazos; si la pelvis cede, eleva menos la pierna o mantén ambos pies apoyados.',
        },
        {
          error:
            'Trasladar el peso corporal hacia las cervicales o encoger la barbilla contra el pecho.',
          correction:
            'Apoya el peso sobre la línea de los omóplatos y los tríceps manteniendo el cuello largo y la garganta relajada.',
        },
      ],
      stop_signal:
        'Detén la extensión de piernas o cierra el bloque si la respiración se corta, aparecen calambres en los isquiotibiales o percibes carga en el cuello o la zona lumbar.',
    },
    {
      exercise_id: 'contrology-swan-dive',
      starting_position:
        'Túmbate boca abajo con las piernas estiradas y activas al ancho de las caderas y los empeines suaves sobre el suelo. Apoya las palmas a la altura de los hombros con los codos pegados a las costillas, presiona ligeramente el pubis contra la esterilla, alarga la columna en horizontal y dirige la mirada hacia el suelo.',
      step_summaries: [
        'Activa piernas y centro suave',
        'Desliza escápulas y alarga cuello',
        'Eleva esternón vértebra a vértebra',
        'Sostén arco largo 2 segundos',
        'Baja alargándote hacia delante',
        'Suelta tensión y enlaza ciclo',
      ],
      execution_steps: [
        'Activa suavemente glúteos y piernas, apoya el pubis firme en el suelo y recoge el ombligo hacia dentro para blindar la zona lumbar antes de iniciar la extensión.',
        'Desliza las escápulas hacia atrás y abajo lejos de las orejas mientras proyectas la coronilla hacia adelante a ras de suelo como si quisieras alargar tu estatura.',
        'Inhala y presiona con suavidad las palmas contra el suelo para despegar nariz, pecho y costillas altas vértebra a vértebra, abriendo el esternón hacia delante sin forzar la espalda baja.',
        'Sostén el arco largo y uniforme durante 2 segundos con los codos suaves cerca del cuerpo, los hombros bajos y la mirada al suelo por delante de la esterilla para no quebrar el cuello.',
        'Al exhalar, flexiona despacio los codos pegados a los costados y apoya de vuelta abdomen, costillas y pecho en orden inverso, buscando aterrizar la frente ligeramente más adelante.',
        'Haz una pausa breve abajo soltando cualquier rigidez en hombros o mandíbula antes de iniciar la siguiente subida fluida.',
      ],
      breathing_and_tempo:
        'Inhala al alargar y abrir el esternón en la subida, sostén 2 segundos sin bloquear el aire y exhala despacio mientras desciendes. Ritmo fluido y sereno: 6–8 segundos por repetición.',
      target_sensation:
        'Apertura cálida del pecho y extensión uniforme a lo largo de la columna dorsal, conectada con glúteos firmes y escápulas bajas sin ningún pellizco lumbar.',
      common_mistakes: [
        {
          error:
            'Empujar con fuerza con los brazos hasta estirar los codos doblando toda la espalda baja.',
          correction:
            'Sube solo lo que te permita abrir el pecho manteniendo el pubis en el suelo, el abdomen activo y los codos suaves.',
        },
        {
          error:
            'Lanzar la cabeza hacia atrás para mirar al techo comprimiendo la zona cervical.',
          correction:
            'Mantén la mirada en un punto del suelo delante de ti imaginando una línea curva continua desde los talones hasta la coronilla.',
        },
        {
          error:
            'Encoger los hombros hacia las orejas al sostener el peso en la parte alta.',
          correction:
            'Piensa en deslizar los omóplatos hacia los bolsillos traseros y presiona los codos suavemente hacia las costillas.',
        },
      ],
      stop_signal:
        'Reduce la altura del arco o finaliza el bloque si la respiración deja de ser amplia, se tensan los hombros o aparece cualquier pinzamiento en la zona lumbar o en las muñecas.',
    },
    {
      exercise_id: 'contrology-swimming',
      starting_position:
        'Túmbate boca abajo sobre una superficie firme con los brazos completamente extendidos por delante de la cabeza al ancho de los hombros y las piernas largas atrás al ancho de las caderas. Presiona el pubis con suavidad contra la esterilla, despega ligeramente el ombligo del suelo, alarga la columna y fija la mirada hacia el suelo entre tus brazos.',
      step_summaries: [
        'Activa abdomen y estabiliza pelvis',
        'Proyecta brazo y pierna opuestos',
        'Eleva primera diagonal en control',
        'Alterna a la diagonal contraria',
        'Mantén aleteo cruzado sin vaivén',
        'Desciende en bloque y descarga',
      ],
      execution_steps: [
        'Inhala alargando todo el cuerpo de puntas de pies a dedos de manos y conecta el abdomen hacia dentro para fijar la pelvis estable contra la esterilla.',
        'Estira aún más el brazo derecho hacia adelante y la pierna izquierda hacia atrás priorizando crecer en longitud antes de ganar altura.',
        'Despega suavemente unos centímetros del suelo el brazo derecho y la pierna izquierda a la vez, manteniendo el cuello largo, la mirada abajo y las escápulas lejos de las orejas.',
        'Al exhalar, desciende esa diagonal con control y eleva de forma simultánea el brazo izquierdo y la pierna derecha sin que la cadera ruede hacia los lados.',
        'Encadena la alternancia contralateral a un ritmo parejo y silencioso, sintiendo el cruce continuo entre el dorsal ancho de un lado y el glúteo del lado contrario.',
        'Al completar el bloque manteniendo la pelvis inmóvil, apoya despacio manos, piernas y frente en el suelo y realiza dos exhalaciones largas para soltar la cadena posterior.',
      ],
      breathing_and_tempo:
        'Inhala durante 2 a 4 cruces suaves y exhala en los siguientes 2 a 4 cruces manteniendo un patrón constante sin apnea. Ritmo fluido y controlado, aproximadamente un cruce por segundo.',
      target_sensation:
        'Activación cruzada y limpia a lo largo de glúteos, erectores espinales y dorsales con el tronco firme como una tabla y las caderas completamente quietas contra el suelo.',
      common_mistakes: [
        {
          error:
            'Elevar demasiado alto brazos y piernas doblando las rodillas y comprimiendo la lumbar.',
          correction:
            'Baja la altura de elevación y alarga las extremidades hacia paredes opuestas manteniendo las rodillas estiradas.',
        },
        {
          error:
            'Balancear la pelvis de lado a lado con cada cambio de brazo y pierna.',
          correction:
            'Ralentiza el ritmo, presiona suavemente ambos huesos frontales de la cadera contra el suelo y activa más el abdomen.',
        },
        {
          error:
            'Levantar la barbilla mirando al frente y sobrecargar la parte alta del cuello.',
          correction:
            'Deja la nariz a pocos centímetros de la esterilla manteniendo la mirada fija abajo y la nuca completamente larga.',
        },
      ],
      stop_signal:
        'Detén la serie en cuanto la pelvis empiece a tambalearse, pierdas la coordinación cruzada, los hombros se suban a las orejas o aparezca fatiga punzante en la espalda baja.',
    },
    {
      exercise_id: 'contrology-the-saw',
      starting_position:
        'Siéntate erguido sobre ambos isquiones con las piernas estiradas y abiertas algo más ancho que las caderas, talones empujando suavemente al frente y pies activos (flexiona ligeramente las rodillas o usa un apoyo bajo los glúteos si tu espalda baja se redondea). Alarga la columna verticalmente, extiende ambos brazos en cruz a la altura de los hombros con palmas al frente y mira al horizonte.',
      step_summaries: [
        'Crece vertical con brazos en cruz',
        'Rota la caja torácica a la derecha',
        'Inclínate por fuera del pie',
        'Pausa al final de la exhalación',
        'Vuelve erguido al eje central',
        'Repite la espiral al lado opuesto',
      ],
      execution_steps: [
        'Inhala profundo creciendo con la coronilla hacia el techo mientras clavas ambos isquiones por igual contra el suelo y alargas los brazos a los lados sin encoger los hombros.',
        'Sin mover ni un milímetro los talones ni despegar los glúteos, gira toda la caja torácica y la cabeza hacia la derecha rotando desde la cintura.',
        'Al exhalar, recoge el abdomen hacia dentro, articula el tronco hacia delante en diagonal y lleva el meñique izquierdo por fuera del pie derecho mientras el brazo derecho se alarga atrás con la palma hacia arriba.',
        'Sostén 1 segundo al vaciar el aire manteniendo el isquion izquierdo firmemente anclado en el suelo para sentir la elongación cruzada sin colapsar el pecho sobre el muslo.',
        'Inhala desenrollando la columna despacio hacia arriba y regresa al centro completamente vertical con ambos brazos de nuevo en cruz.',
        'Rota ahora el tórax hacia la izquierda y repite la inclinación llevando el meñique derecho por fuera del pie izquierdo, alternando ambos lados de forma simétrica.',
      ],
      breathing_and_tempo:
        'Inhala creciendo y rotando el tronco, exhala profundo y completo al inclinarte hacia el pie e inhala al volver erguido al centro. Ritmo pausado: 8 segundos por cada lado.',
      target_sensation:
        'Rotación torácica limpia con expansión de las costillas posteriores, estiramiento diagonal de la espalda y apertura activa de isquiotibiales manteniendo ambos glúteos enraizados.',
      common_mistakes: [
        {
          error:
            'Despegar el glúteo contrario del suelo o dejar que un pie se deslice más adelante que el otro.',
          correction:
            'Fija ambos talones en el suelo como si empujaran una pared y mantén pesado el isquion opuesto al lado hacia el que te inclinas.',
        },
        {
          error:
            'Sentarse desplomado sobre el sacro con la zona lumbar encorvada antes de girar.',
          correction:
            'Flexiona ligeramente las rodillas o siéntate sobre una toalla doblada para liberar los isquiotibiales y mantener la espalda vertical.',
        },
        {
          error:
            'Mover únicamente los brazos sin girar de verdad las costillas ni la columna dorsal.',
          correction:
            'Mantén los brazos alineados con el pecho y lidera la rotación desde el esternón siguiendo con la mirada hacia la mano trasera.',
        },
      ],
      stop_signal:
        'Acorta el alcance o detén el ejercicio si la exhalación se vuelve forzada, los glúteos se despegan al girar o notas tirón agudo detrás de la rodilla o en la lumbar.',
    },
    {
      exercise_id: 'contrology-side-bend-arch',
      starting_position:
        'Siéntate de costado sobre tu cadera derecha con las rodillas flexionadas y el pie izquierdo apoyado plano en el suelo justo por delante del tobillo derecho. Apoya la mano derecha firme un palmo por delante de la línea del hombro con dedos abiertos mirando afuera (o el antebrazo si tus muñecas están sensibles), descansa el brazo izquierdo sobre la rodilla superior, alarga el cuello y mira al frente.',
      step_summaries: [
        'Afirma mano y estabiliza escápula',
        'Eleva cadera en arco lateral',
        'Alarga brazo sobre la oreja',
        'Sostén la cima sin hundirte',
        'Baja la cadera con control',
        'Completa mitad y cambia de lado',
      ],
      execution_steps: [
        'Empuja suavemente el suelo con la mano derecha separando el hombro de la oreja para activar el serrato y afirma las plantas de ambos pies antes de despegar la cadera.',
        'Al exhalar, presiona con firmeza la mano y los pies contra el suelo para extender las piernas y elevar la cadera alta describiendo un arco lateral amplio y elástico.',
        'Mientras subes la pelvis, traza un gran semicírculo con el brazo izquierdo pasándolo largo por encima de la oreja hacia el lado contrario, acompañando suavemente con la mirada hacia la mano de apoyo.',
        'Sostén 1 a 2 segundos en el punto más alto manteniendo fuertes los oblicuos del costado inferior, los glúteos activos y el tronco alineado sin rotar el pecho hacia el suelo.',
        'Inhala flexionando despacio las rodillas y desciende la cadera con control hacia el suelo sin desplomarte sobre el hombro de apoyo mientras devuelves el brazo izquierdo hacia la rodilla.',
        'Enlaza repeticiones limpias hasta completar la mitad del tiempo y gira después sobre la cadera izquierda para ejecutar el mismo arco lateral de forma simétrica.',
      ],
      breathing_and_tempo:
        'Exhala con firmeza durante la elevación en arco e inhala controlando el descenso de la cadera. Ritmo fluido y potente sin brusquedad: 4–5 segundos por arco completo.',
      target_sensation:
        'Conexión tensa y elástica de toda la cadena lateral —pie, cadera, oblicuos y serrato del lado de apoyo— combinada con apertura expansiva de las costillas del costado superior.',
      common_mistakes: [
        {
          error:
            'Colocar la mano de apoyo exactamente debajo del hombro quedando encogido al subir.',
          correction:
            'Adelanta la mano un palmo respecto al hombro antes de despegar para que, al elevar la cadera, el brazo quede perpendicular al suelo.',
        },
        {
          error:
            'Hundir el pecho hacia el hombro de apoyo o dejar que la cadera caiga hacia atrás.',
          correction:
            'Empuja el suelo activamente separando las costillas del hombro y empuja suavemente la pelvis hacia adelante activando los glúteos.',
        },
        {
          error:
            'Dejarse caer de golpe sobre la cadera al bajar perdiendo la tensión del tronco.',
          correction:
            'Frena todo el descenso manteniendo el hombro estable y roza apenas el suelo con la cadera antes de volver a subir.',
        },
      ],
      stop_signal:
        'Corta el lado o cambia a la variante sobre antebrazo en cuanto el hombro de apoyo pierda estabilidad, las piernas resbalen o aparezca molestia en muñeca o zona lumbar.',
    },

    // =========================================================================
    // 4.9 Bloque Maestro de Flexibilidad Activa y Movilidad — 14 ejercicios
    // =========================================================================
    {
      exercise_id: 'mob-cossack-squat-flow',
      starting_position:
        'Colócate de pie separando los pies aproximadamente al doble del ancho de tus hombros con las puntas ligeramente abiertas unos 15–20° hacia afuera. Mantén las rodillas desbloqueadas, la pelvis neutra, la columna larga con el pecho abierto, los brazos libres al frente para equilibrarte y la mirada horizontal.',
      step_summaries: [
        'Desplaza el peso a la derecha',
        'Baja profundo sobre ese talón',
        'Gira punta opuesta al techo',
        'Sostén 2 segundos pecho erguido',
        'Transiciona suave al otro lado',
        'Alterna ambos lados con fluidez',
      ],
      execution_steps: [
        'Inhala y traslada el peso corporal hacia la pierna derecha dirigiendo esa rodilla en la misma dirección que los dedos del pie para que no colapse hacia dentro.',
        'Al exhalar, flexiona la cadera y la rodilla derecha descendiendo todo lo que te permita mantener el talón derecho completamente pegado al suelo y la espalda larga.',
        'Conforme bajas, extiende por completo la pierna izquierda girando la punta de ese pie hacia el techo sobre el talón para abrir con limpieza aductores e isquiotibiales.',
        'Mantén el punto más bajo 2 segundos proyectando los brazos al frente como contrapeso, el pecho erguido y la respiración fluida sin encorvar la zona lumbar.',
        'Empuja el suelo con el talón derecho y desplaza la cadera hacia la izquierda deslizándote por abajo —o subiendo un poco el centro si estás ganando rango— hasta cargar el pie izquierdo.',
        'Desciende con el mismo control sobre el talón izquierdo rotando ahora la punta derecha hacia el techo y continúa alternando lados de forma simétrica.',
      ],
      breathing_and_tempo:
        'Exhala al descender profundamente hacia cada lado e inhala durante la transición hacia el lado contrario. Ritmo fluido y controlado: 4–5 segundos por cambio de lado con 2 segundos de pausa abajo.',
      target_sensation:
        'Apertura profunda y limpia en la cara interna del muslo extendido y el tobillo cargado, con total control muscular en caderas y espalda erguida sin tirones.',
      common_mistakes: [
        {
          error:
            'Despegar el talón de la pierna flexionada cargando todo el peso sobre la punta del pie.',
          correction:
            'Baja solo hasta la profundidad donde el talón siga pegado al suelo o sujeta un apoyo delante para equilibrar el peso atrás.',
        },
        {
          error:
            'Dejar que la rodilla de carga se hunda hacia dentro al iniciar el descenso.',
          correction:
            'Empuja activamente la rodilla hacia afuera siguiendo la línea del segundo y tercer dedo del pie durante todo el recorrido.',
        },
        {
          error:
            'Redondear la espalda media dejando caer el pecho hacia el suelo en el fondo.',
          correction:
            'Lleva las manos al frente como contrapeso, abre las clavículas y limita la profundidad hasta dominar el torso erguido.',
        },
      ],
      stop_signal:
        'Reduce la profundidad o detén el flujo si la respiración se bloquea, el talón se levanta repetidamente o percibes pinzamiento agudo en la ingle, la rodilla o el tobillo.',
    },
    {
      exercise_id: 'feline-active-pigeon',
      starting_position:
        'Desde cuadrupedia sobre esterilla o césped, lleva la rodilla derecha adelante cerca de la muñeca derecha colocando la espinilla en diagonal cómoda sin forzar la rodilla y estira la pierna izquierda larga atrás con el empeine apoyado. Nivela ambas caderas mirando al frente, alarga la columna apoyando manos o yemas a los lados y dirige la mirada al suelo delante de ti.',
      step_summaries: [
        'Nivela ambas caderas al frente',
        'Empuja la espinilla 5 segundos',
        'Exhala y desciende el torso',
        'Respira lento en nuevo rango',
        'Completa 3 ciclos activos',
        'Vuelve a cuadrupedia y cambia',
      ],
      execution_steps: [
        'Asegúrate de que la pelvis queda nivelada mirando al frente sin volcar el peso hacia el glúteo derecho; si el glúteo queda muy alto, coloca una toalla doblada debajo para dar soporte estable.',
        'Inhala y presiona activamente la espinilla y el borde externo del pie derecho contra el suelo durante 5 segundos como si quisieras despegar la cadera, activando glúteo y cadera profunda.',
        'Al terminar los 5 segundos, exhala largo por la nariz soltando la contracción y camina con las manos hacia delante o apoya los antebrazos para bajar el torso con la espalda larga.',
        'Mantén el nuevo rango durante una respiración nasal pausada permitiendo que el glúteo profundo y la zona lumbar se suelten sin perder la nivelación pélvica.',
        'Repite dos ciclos más de 5 segundos de presión activa de espinilla seguidos de exhalación y descenso suave, sumando 3 ciclos completos en este lado.',
        'Apoya firme las palmas para salir hacia cuadrupedia, estira brevemente la pierna derecha atrás y repite exactamente los mismos 3 ciclos con la pierna izquierda delante.',
      ],
      breathing_and_tempo:
        'Inhala preparando la contracción, respira controlado durante los 5 segundos de empuje de espinilla y exhala lento por la nariz al ceder y bajar el torso. Tres ciclos pausados por cada pierna.',
      target_sensation:
        'Estiramiento profundo, cálido y progresivo en la cara lateral del glúteo y piramidal delantero, acompañado de alivio lumbar y cero presión incómoda en la rodilla.',
      common_mistakes: [
        {
          error:
            'Forzar la espinilla paralela al borde de la esterilla retorciendo la rodilla delantera.',
          correction:
            'Acerca el talón delantero hacia la ingle en un ángulo cerrado y cómodo; el estiramiento debe sentirse solo en el glúteo, nunca en la rodilla.',
        },
        {
          error:
            'Dejarse caer sentado de costado sobre el glúteo delantero abriendo la cadera trasera.',
          correction:
            'Dirige la parte frontal del muslo trasero hacia el suelo y apoya una manta doblada bajo el glúteo delantero si hace falta.',
        },
        {
          error:
            'Desplomar la cabeza y encorvar la espalda alta intentando tocar el suelo con la frente.',
          correction:
            'Proyecta el esternón hacia delante manteniendo el cuello largo aunque el torso se quede más alto.',
        },
      ],
      stop_signal:
        'Sal suavemente de la postura si la respiración pierde calma o aparece cualquier sensación de tirón, pellizco o presión dentro de la rodilla delantera.',
    },
    {
      exercise_id: 'feline-dynamic-frog',
      starting_position:
        'Apoya ambas rodillas sobre una esterilla acolchada o césped separándolas cómodamente sin dolor, manteniendo los tobillos alineados justo detrás de las rodillas en ángulo de 90° y los bordes internos de los pies planos en el suelo. Apoya los antebrazos paralelos al ancho de los hombros, conserva la pelvis y la columna neutras y dirige la mirada al suelo entre las manos.',
      step_summaries: [
        'Alinea rodillas, tobillos y eje',
        'Desliza cadera atrás al exhalar',
        'Pausa 2 segundos abriendo ingles',
        'Balancea suave adelante al inhalar',
        'Encadena vaivén lento y respirado',
      ],
      execution_steps: [
        'Verifica que las rodillas y los tobillos forman ángulos rectos y que tu abdomen mantiene un tono suave para evitar que la espalda baja se hunda.',
        'Al exhalar, presiona ligeramente el suelo con los antebrazos y empuja la cadera despacio hacia atrás en línea recta hasta sentir una apertura amplia y tolerable en ingles y aductores.',
        'Haz una pausa de 2 segundos en el punto más posterior manteniendo el sacro y la columna largos (sin redondear el glúteo hacia abajo) mientras relajas mandíbula y suelo pélvico.',
        'Inhala profundo y balancea la cadera suavemente hacia adelante sobre los antebrazos aliviando ligeramente la tensión interna sin levantar los pies ni deslizar las rodillas.',
        'Encadena este vaivén lento y continuo al ritmo de tu respiración, permitiendo que las rodillas se separen unos milímetros más solo si la zona cede de forma natural.',
      ],
      breathing_and_tempo:
        'Exhala largo y tranquilo mientras llevas la pelvis hacia atrás e inhala al deslizarla hacia delante. Ritmo muy pausado: 5–6 segundos por cada ciclo completo de ida y vuelta.',
      target_sensation:
        'Apertura profunda y simétrica de la cápsula de ambas caderas y los aductores internos, con la zona lumbar descargada y una sensación progresiva de soltura pélvica.',
      common_mistakes: [
        {
          error:
            'Juntar los pies detrás de los glúteos perdiendo la alineación de los tobillos con las rodillas.',
          correction:
            'Mantén las espinillas paralelas entre sí y los bordes internos de los pies apoyados hacia afuera en 90°.',
        },
        {
          error:
            'Arquear la zona lumbar hacia el suelo al empujar la cadera atrás.',
          correction:
            'Activa ligeramente el abdomen y detén el desplazamiento atrás en el instante en que la pelvis quiera bascular.',
        },
        {
          error:
            'Abrir las rodillas al máximo de golpe generando defensa muscular y rigidez.',
          correction:
            'Empieza con una apertura moderada del 70 % y deja que la respiración y el balanceo suave ganen rango poco a poco.',
        },
      ],
      stop_signal:
        'Recorta el recorrido atrás o sal suavemente llevando las rodillas juntas si la respiración se tensa o notas dolor punzante en la cara interna de las rodillas o las ingles.',
    },
    {
      exercise_id: 'feline-couch-psoas-opener',
      starting_position:
        'Colócate de rodillas de espaldas a una pared, banco o árbol sobre una esterilla o toalla doblada. Apoya el empeine derecho atrás contra el soporte vertical acercando la rodilla derecha según tu comodidad y adelanta el pie izquierdo plano en el suelo a 90° bajo la rodilla. Mantén las caderas niveladas al frente, apoya las manos sobre el muslo izquierdo o el suelo con columna larga y mira al frente.',
      step_summaries: [
        'Afirma pie delantero y glúteo',
        'Bascula pelvis bloqueando lumbar',
        'Incorpora el torso con control',
        'Eleva brazo e inclina suave',
        'Respira 4 ciclos en apertura',
        'Baja despacio y cambia de pierna',
      ],
      execution_steps: [
        'Clava toda la planta del pie izquierdo en el suelo y activa con firmeza el glúteo derecho para crear un anclaje seguro en la cadera trasera antes de incorporar el tronco.',
        'Bascula la pelvis suavemente hacia atrás (recogiendo el pubis hacia el ombligo) para evitar que la espalda baja se arquee y dirigir el estiramiento a la parte frontal de la cadera y el muslo derecho.',
        'Inhala y eleva progresivamente el torso apoyando las manos en el muslo izquierdo o las caderas, deteniéndote a la altura donde tu lumbar siga neutra y sin compresión.',
        'Al exhalar, estira el brazo derecho hacia el techo alargando el costado e inclínate suavemente hacia el lado izquierdo para expandir toda la cadena fascial anterior.',
        'Mantén la posición durante 4 a 5 respiraciones nasales profundas reforzando ligeramente el glúteo derecho en cada exhalación para liberar psoas y recto femoral.',
        'Baja primero el brazo y apoya las manos en el suelo para descargar la rodilla derecha con suavidad; luego cambia de pierna colocando la rodilla izquierda atrás y repite de forma simétrica.',
      ],
      breathing_and_tempo:
        'Inhala profundo hacia las costillas laterales y exhala largo mientras refuerzas el glúteo trasero y profundizas la apertura. Sostén 40–45 segundos respirados por cada lado.',
      target_sensation:
        'Elongación intensa pero controlada a lo largo de la parte frontal del muslo, el flexor de cadera y el costado elevado, con total alivio y estabilidad en la zona lumbar.',
      common_mistakes: [
        {
          error:
            'Pegar demasiado la rodilla trasera a la pared y compensar quebrando la espalda baja hacia atrás.',
          correction:
            'Aleja la rodilla unos centímetros de la pared, activa glúteo y abdomen y prioriza la pelvis nivelada sobre acercar la espalda al soporte.',
        },
        {
          error:
            'Relajar el glúteo de la pierna trasera dejándote colgar pasivamente sobre la cápsula de cadera.',
          correction:
            'Mantén una contracción suave pero constante del glúteo trasero durante toda la postura para proteger la cadera y multiplicar la apertura.',
        },
        {
          error:
            'Apoyar la rodilla trasera directamente sobre suelo duro generando molestia en la rótula.',
          correction:
            'Usa siempre una toalla gruesa doblada o doble esterilla bajo la rodilla y eleva ligeramente la rodilla un centímetro si aún molesta.',
        },
      ],
      stop_signal:
        'Separa la rodilla del soporte o termina el lado si no puedes respirar largo con calma, aparece tensión en la espalda baja o percibes presión directa en la rótula.',
    },
    {
      exercise_id: 'feline-open-book-spiral',
      starting_position:
        'Túmbate de costado sobre tu lado izquierdo en una esterilla con caderas y rodillas flexionadas a 90° delante del tronco, una rodilla exactamente apilada sobre la otra (puedes apoyar la cabeza sobre un cojín bajo). Estira ambos brazos largos al frente a la altura del pecho juntando las palmas, alarga la columna y dirige la mirada hacia tus manos.',
      step_summaries: [
        'Fija ambas rodillas juntas',
        'Eleva brazo en arco al inhalar',
        'Abre pecho atrás al exhalar',
        'Respira amplio en máxima apertura',
        'Cierra despacio siguiendo la mano',
        'Repite y cambia al otro costado',
      ],
      execution_steps: [
        'Alinea bien ambas rodillas una encima de la otra y, si notas que la superior tiende a deslizarse, sujétala con suavidad usando tu mano izquierda para inmovilizar la pelvis.',
        'Inhala profundo y eleva el brazo derecho hacia el techo en un arco amplio con el codo largo mientras acompañas todo el recorrido con los ojos.',
        'Al exhalar, continúa rotando la caja torácica para llevar el brazo derecho hacia el suelo del lado opuesto abriendo el pecho y girando suavemente la cabeza hacia esa mano.',
        'Detente en tu máxima apertura cómoda y realiza una respiración nasal completa hacia el pecho buscando acercar ambos hombros al suelo sin despegar las rodillas entre sí.',
        'Inhala de nuevo y recorre el arco en sentido inverso trayendo el brazo derecho despacio hasta juntar de nuevo ambas palmas delante del pecho.',
        'Completa entre 4 y 5 aperturas lentas y fluidas sobre este costado y cambia después al lado derecho para repetir exactamente el mismo movimiento abriendo el brazo izquierdo.',
      ],
      breathing_and_tempo:
        'Inhala al elevar el brazo hacia el techo, exhala largo mientras abres el tórax hacia atrás, haz una respiración completa en la apertura y cierra al inhalar. Ritmo lento: 8–10 segundos por ciclo.',
      target_sensation:
        'Rotación torácica limpia y descompresiva en la espalda media junto con una apertura amable de pectoral y hombro anterior, manteniendo la zona lumbar completamente tranquila.',
      common_mistakes: [
        {
          error:
            'Dejar que la rodilla superior se despegue y ruede atrás para conseguir tocar el suelo con la mano.',
          correction:
            'Prioriza mantener las rodillas juntas en el suelo aunque el hombro o la mano queden flotando a unos centímetros; la rotación debe nacer del tórax.',
        },
        {
          error:
            'Dejar caer el brazo demasiado por encima de la cabeza o por debajo del hombro forzando el manguito.',
          correction:
            'Mantén el brazo abierto en línea con el pecho o ligeramente en diagonal baja si notas tirantez en la parte anterior del hombro.',
        },
        {
          error:
            'Girar el brazo deprisa dejando la cabeza quieta mirando hacia el frente.',
          correction:
            'Mueve el brazo lento y deja que los ojos y el cuello acompañen de forma natural todo el arco de apertura.',
        },
      ],
      stop_signal:
        'Reduce la amplitud del giro o detén la repetición si aparece hormigueo en el brazo abierto, pierdes la fluidez respiratoria o notas molestia en el hombro anterior.',
    },
    {
      exercise_id: 'feline-puppy-pose',
      starting_position:
        'Colócate en cuadrupedia sobre la esterilla con las rodillas al ancho de las caderas, los empeines relajados en el suelo y la pelvis exactamente encima de las rodillas con los muslos verticales. Apoya las manos abiertas al ancho de los hombros, mantén la espalda larga en neutro y dirige la mirada hacia el suelo entre tus manos.',
      step_summaries: [
        'Camina manos lejos al frente',
        'Activa codos y recoge abdomen',
        'Derrite esternón al exhalar',
        'Expande costillas en apertura',
        'Recoge manos para salir suave',
      ],
      execution_steps: [
        'Manteniendo las caderas exactamente sobre la vertical de las rodillas (sin sentarte hacia los talones), camina con ambas manos lo más lejos posible hacia adelante.',
        'Afirma las palmas y las yemas contra el suelo manteniendo los codos extendidos y activos, y recoge suavemente el abdomen para que la extensión ocurra en la espalda alta y no en la lumbar.',
        'Al exhalar despacio, deja caer el esternón y las axilas hacia el suelo acercando la frente a la esterilla (o la barbilla solo si el cuello se siente completamente libre y sin presión).',
        'Permanece en la apertura realizando respiraciones lentas hacia las costillas laterales y la espalda media, sintiendo cómo cada exhalación abre un poco más los dorsales y los hombros.',
        'Al completar el tiempo, empuja suavemente el suelo con las palmas, redondea ligeramente la espalda alta y camina con las manos de vuelta hacia las rodillas para incorporarte con calma.',
      ],
      breathing_and_tempo:
        'Inhala expandiendo las costillas hacia los lados y exhala largo durante 4–5 segundos dejando ceder el pecho hacia el suelo. Mantén un ritmo respiratorio sereno durante todo el bloque.',
      target_sensation:
        'Estiramiento amplio y liberador desde las palmas y axilas a lo largo de los dorsales, acompañado de extensión suave en la columna torácica sin pinzamiento en hombros ni lumbar.',
      common_mistakes: [
        {
          error:
            'Llevar los glúteos hacia atrás sobre los talones convirtiendo la postura en un descanso pasivo.',
          correction:
            'Comprueba que tus muslos permanecen verticales con la cadera alineada directamente encima de las rodillas.',
        },
        {
          error:
            'Hundir la espalda baja sin activar el abdomen y colapsar las costillas inferiores al suelo.',
          correction:
            'Recoge ligeramente el ombligo y proyecta el estiramiento desde la parte alta del pecho y las axilas.',
        },
        {
          error:
            'Juntar demasiado las manos provocando pellizco en la parte superior de los hombros.',
          correction:
            'Abre las manos algo más ancho que los hombros y rota suavemente las axilas hacia dentro para dar espacio articular.',
        },
      ],
      stop_signal:
        'Acorta la distancia de las manos o pasa a postura del niño activa si la respiración se encoge o sientes pinzamiento agudo en la parte superior del hombro o adormecimiento en las manos.',
    },
    {
      exercise_id: 'mob-elephant-walk',
      starting_position:
        'Colócate de pie con los pies paralelos al ancho de tus caderas. Inclínate hacia adelante doblando desde las caderas, flexiona generosamente ambas rodillas para acercar el abdomen a los muslos y apoya ambas palmas planas en el suelo delante de los pies (o sobre un escalón firme si tu espalda baja se redondea); deja la cabeza colgando relajada con la mirada entre las rodillas.',
      step_summaries: [
        'Ancla palmas y abdomen cerca',
        'Estira la pierna derecha lento',
        'Pausa 1 s sin levantar manos',
        'Flexiona y estira la izquierda',
        'Encadena pasos a ritmo pausado',
        'Sube vértebra a vértebra despacio',
      ],
      execution_steps: [
        'Presiona con firmeza ambas palmas sobre el suelo o soporte manteniendo el torso relajado y el abdomen cerca de los muslos para proteger la zona lumbar.',
        'Al exhalar, extiende lentamente la rodilla derecha empujando el talón derecho hacia el suelo y elevando ese isquion al techo mientras la rodilla izquierda permanece bien flexionada.',
        'Detente 1 segundo en tu punto de máxima extensión cómoda percibiendo el alargamiento continuo detrás del muslo y el gemelo sin levantar las palmas ni forzar un bloqueo brusco.',
        'Inhala flexionando suavemente la rodilla derecha y exhala estirando ahora la rodilla izquierda con el mismo control mientras la pierna derecha vuelve a flexionarse.',
        'Encadena la alternancia de una pierna y otra a ritmo tranquilo y continuo, dejando el cuello completamente suelto y ganando longitud progresiva con cada cambio.',
        'Al terminar el tiempo, flexiona ambas rodillas, reparte el peso por igual en toda la planta de los pies y desenrolla la espalda muy despacio hacia arriba.',
      ],
      breathing_and_tempo:
        'Exhala suave cada vez que extiendes una rodilla e inhala durante el cambio hacia la pierna contraria. Ritmo pausado y constante: unos 2 segundos por cada extensión alterna.',
      target_sensation:
        'Deslizamiento limpio y progresivo a lo largo de gemelos e isquiotibiales sin tensión punzante detrás de la rodilla ni tirón molesto en la zona lumbar.',
      common_mistakes: [
        {
          error:
            'Colgar con las manos lejos del suelo y la espalda muy redondeada intentando estirar ambas piernas.',
          correction:
            'Apoya las manos sobre un escalón, bloque o banco bajo y flexiona bien la pierna de descanso para mantener la espalda larga.',
        },
        {
          error:
            'Dar tirones rápidos para bloquear la rodilla hacia atrás con rebote.',
          correction:
            'Extiende la pierna lentamente hasta una tensión cómoda del 7 sobre 10 y evita golpear el final articular de la rodilla.',
        },
        {
          error:
            'Despegar los talones o levantar la palma del mismo lado al extender la pierna.',
          correction:
            'Mantén ambos talones y ambas manos firmes en su apoyo durante toda la caminata reduciendo ligeramente la extensión si hace falta.',
        },
      ],
      stop_signal:
        'Eleva el apoyo de las manos o detén el ejercicio si la respiración se acelera, aparece sensación eléctrica detrás de la rodilla o notas ligero mareo al permanecer invertido.',
    },
    {
      exercise_id: 'mob-atg-ankle-knee-glide',
      starting_position:
        'Adopta una zancada amplia y estable colocando el pie derecho plano delante (en el suelo o elevado sobre un escalón bajo si tu rodilla está sensible) y la pierna izquierda larga atrás apoyada sobre el metatarso con la rodilla extendida. Alinea ambas caderas al frente, mantén la columna erguida con manos en caderas o sobre el muslo delantero y mira al horizonte.',
      step_summaries: [
        'Afirma talón y glúteo trasero',
        'Desliza rodilla sobre la punta',
        'Cubre el gemelo en el fondo',
        'Pausa controlada sin rebote',
        'Empuja atrás hasta el inicio',
        'Completa serie y cambia pierna',
      ],
      execution_steps: [
        'Enraíza toda la planta del pie derecho —especialmente el talón— contra la superficie y activa ligeramente el glúteo izquierdo para mantener la pierna trasera estirada.',
        'Inhala y desliza suavemente la rodilla derecha hacia delante siguiendo la línea de los dedos medios del pie, sobrepasando la punta todo lo que te permita tu tobillo sin levantar el talón.',
        'Profundiza el avance buscando que el isquiotibial derecho cubra el gemelo mientras el torso se mantiene erguido y la cadera izquierda se abre por delante.',
        'Sostén 1 a 2 segundos en tu máximo rango indoloro sin rebotar ni dejar que la rodilla colapse hacia dentro, manteniendo el pecho alto y la respiración tranquila.',
        'Al exhalar, presiona firmemente el suelo con todo el pie derecho para empujar hacia atrás y extender de nuevo la rodilla delantera con control.',
        'Completa de 6 a 8 deslizamientos fluidos sobre la pierna derecha y cambia de guardia para ejecutar el mismo recorrido con el pie izquierdo delante.',
      ],
      breathing_and_tempo:
        'Inhala al deslizar la rodilla hacia adelante en control y exhala al empujar suavemente de regreso. Ritmo lento y deliberado: 4–5 segundos por repetición con 1–2 segundos de pausa en el fondo.',
      target_sensation:
        'Compresión elástica cómoda en la parte delantera del tobillo, alargamiento de sóleo y flexor de cadera trasero y control sólido de la rodilla en rango profundo sin dolor.',
      common_mistakes: [
        {
          error:
            'Despegar el talón delantero demasiado pronto en lugar de trabajar la dorsiflexión real del tobillo.',
          correction:
            'Mantén el talón delantero apoyado o eleva el pie delantero sobre un escalón para avanzar la rodilla con menor demanda.',
        },
        {
          error:
            'Dejar caer el pecho sobre el muslo delantero y flexionar la rodilla trasera perdiendo la apertura.',
          correction:
            'Conserva la pierna trasera lo más estirada posible activando ese glúteo y mantén el esternón mirando al frente.',
        },
        {
          error:
            'Hundir la rodilla delantera hacia el interior al acercarte al fondo de la zancada.',
          correction:
            'Dirige conscientemente la rodilla sobre el borde externo del pie y afirma el arco plantar durante toda la bajada.',
        },
      ],
      stop_signal:
        'Eleva el pie delantero sobre un escalón o detén el bloque si pierdes la fluidez respiratoria o aparece dolor punzante delante de la rótula o un bloqueo agudo en el tobillo.',
    },
    {
      exercise_id: 'feline-thread-the-needle',
      starting_position:
        'Colócate en cuadrupedia sobre la esterilla alineando las muñecas debajo de los hombros y las rodillas debajo de las caderas, con los empeines relajados atrás. Mantén la pelvis nivelada, la columna larga en neutro con abdomen suave activo y la mirada dirigida al suelo entre ambas manos.',
      step_summaries: [
        'Abre brazo derecho al techo',
        'Enhebra brazo bajo el pecho',
        'Apoya hombro y sien suaves',
        'Empuja mano para rotar tórax',
        'Haz 3 respiraciones profundas',
        'Vuelve a cuatro patas y cambia',
      ],
      execution_steps: [
        'Afirma la palma izquierda contra el suelo, inhala profundo y despega el brazo derecho abriéndolo hacia el techo mientras rotas el pecho a la derecha siguiendo la mano con la mirada.',
        'Al exhalar, pasa el brazo derecho por debajo del pecho y por detrás de la muñeca izquierda deslizando el dorso de la mano lo más lejos posible por el suelo.',
        'Flexiona con control el codo izquierdo y apoya suavemente la parte posterior del hombro derecho y la sien derecha sobre la esterilla manteniendo las caderas altas sobre las rodillas.',
        'Presiona suavemente el suelo con la mano izquierda frente a tu cara (o estira ese brazo largo por encima de la cabeza) para profundizar la apertura entre los omóplatos.',
        'Sostén la torsión durante 3 respiraciones nasales largas y lentas dirigiendo el aire hacia la espalda media mientras relajas cuello y mandíbula.',
        'Empuja con la mano izquierda para desenvolver el tronco hasta volver a cuadrupedia, reequilibra ambos apoyos y repite exactamente la misma secuencia con el brazo izquierdo.',
      ],
      breathing_and_tempo:
        'Inhala al abrir hacia el cielo, exhala al deslizar el brazo por debajo y realiza 3 respiraciones completas y lentas en la torsión (unos 15–20 segundos) antes de cambiar de lado.',
      target_sensation:
        'Estiramiento descompresivo entre las escápulas y la parte posterior del hombro apoyado, combinado con una rotación torácica limpia y sin presión cervical.',
      common_mistakes: [
        {
          error:
            'Desplazar toda la cadera hacia el lado contrario perdiendo la rotación en la espalda media.',
          correction:
            'Mantén las caderas centradas y altas justo encima de las rodillas para que el giro suceda en la caja torácica.',
        },
        {
          error:
            'Cargar demasiado peso sobre la cabeza o girar bruscamente el cuello contra el suelo.',
          correction:
            'Reparte el soporte entre la parte posterior del hombro, el brazo extendido y la mano contraria dejando la sien apenas apoyada.',
        },
        {
          error:
            'Aguantar la respiración al quedar comprimido el pecho en la torsión.',
          correction:
            'Exhala más despacio y envía el aire hacia la espalda alta notando cómo las costillas se expanden por detrás.',
        },
      ],
      stop_signal:
        'Deshaz la torsión con suavidad si la respiración se vuelve corta o aparece molestia en el cuello, hormigueo en el brazo inferior o presión desagradable en el hombro apoyado.',
    },
    {
      exercise_id: 'mob-floor-scorpion',
      starting_position:
        'Túmbate boca abajo sobre una esterilla firme con ambas piernas estiradas atrás y los brazos completamente abiertos en cruz a la altura de los hombros con las palmas hacia el suelo. Apoya cómodamente la mejilla derecha sobre la esterilla, deja los hombros amplios lejos de las orejas y relaja la columna antes de iniciar el giro.',
      step_summaries: [
        'Ancla el hombro contrario',
        'Flexiona rodilla y despega muslo',
        'Cruza el pie hacia la mano',
        'Respira 3 segundos en espiral',
        'Regresa al centro sin tirones',
        'Alterna hacia el lado opuesto',
      ],
      execution_steps: [
        'Presiona suavemente la palma y el hombro izquierdo contra el suelo para fijar el tren superior y proteger la articulación antes de girar la cadera.',
        'Inhala, flexiona la rodilla derecha a unos 90° y despega el muslo derecho unos centímetros del suelo activando ligeramente el glúteo.',
        'Al exhalar despacio, rota la pelvis llevando el pie derecho por detrás del cuerpo en dirección a la mano izquierda, avanzando solo mientras el hombro izquierdo siga apoyado.',
        'Detente durante 3 segundos donde el pie roce el suelo o quede en control respirando amplio hacia el pecho, el hombro izquierdo y el flexor de cadera derecho.',
        'Inhala y deshaz lentamente la torsión devolviendo la cadera y la pierna derecha boca abajo sin dejarte caer de golpe.',
        'Gira la cabeza hacia el otro lado, ancla ahora el hombro derecho y repite el cruce llevando el pie izquierdo hacia la mano derecha alternando ambos lados con fluidez.',
      ],
      breathing_and_tempo:
        'Inhala al preparar y despegar la pierna, exhala lento al cruzar hacia el lado contrario, sostén 3 segundos respirando fluido e inhala al volver al centro. Ritmo pausado: 8 segundos por lado.',
      target_sensation:
        'Estiramiento integral en diagonal que conecta pectoral y hombro anterior con oblicuos, psoas y torsión lumbar controlada, sin tirones ni rigidez brusca.',
      common_mistakes: [
        {
          error:
            'Lanzar la pierna con inercia buscando tocar la mano a toda costa y retorciendo la espalda baja.',
          correction:
            'Mueve la pierna muy despacio guiada por el glúteo y detente en cuanto sientas una apertura clara, aunque el pie quede lejos de la mano.',
        },
        {
          error:
            'Despegar por completo el hombro contrario del suelo perdiendo la apertura pectoral.',
          correction:
            'Mantén el hombro opuesto pesado sobre la esterilla y, si tira demasiado, baja ligeramente ese brazo en diagonal por debajo de la línea del hombro.',
        },
        {
          error:
            'Tensar el cuello mirando hacia el lado equivocado o conteniendo el aire en la torsión.',
          correction:
            'Apoya la mejilla con el cuello relajado y suelta el aire despacio mientras la pelvis rota.',
        },
      ],
      stop_signal:
        'Reduce el alcance del cruce o detén el movimiento si la respiración se bloquea o percibes pinzamiento agudo en la zona lumbar o en la parte anterior del hombro apoyado.',
    },
    {
      exercise_id: 'dns-full-body-cars',
      starting_position:
        'Colócate de pie erguido con los pies paralelos al ancho de las caderas bien apoyados en el suelo, rodillas desbloqueadas y pelvis en neutro. Deja los brazos largos a los costados con los puños suavemente cerrados, alarga la coronilla hacia el techo, activa una tensión ligera y estable en el abdomen y mantén la mirada al frente.',
      step_summaries: [
        'Activa irradiación suave global',
        'Traza círculos lentos de cuello',
        'Rota cada hombro al perímetro',
        'Articula círculos de caja torácica',
        'Traza círculos amplios de cadera',
        'Rodea zonas rígidas sin dolor',
      ],
      execution_steps: [
        'Inhala y crea una irradiación suave del 20–30 % en abdomen, glúteos y piernas para mantener el tronco quieto de modo que solo gire la articulación objetivo.',
        'Lleva la barbilla al pecho, deslízala hacia la clavícula derecha, inclina la oreja atrás sin pellizcar la nuca y cierra por el lado izquierdo; haz 2 círculos lentos en cada sentido.',
        'Con el pecho inmóvil, eleva el brazo derecho al frente junto a la oreja, rota el pulgar hacia afuera al pasar atrás y baja junto a la cadera; completa 2 círculos adelante y atrás con cada hombro.',
        'Cruza los brazos sobre el pecho y dibuja un círculo limpio y controlado con la espalda alta (flexión, inclinación lateral y rotación suave) dejando la pelvis fija.',
        'Apoya una mano en un soporte si lo necesitas, sube la rodilla derecha al pecho, ábrela hacia afuera, rota el talón arriba llevando la pierna atrás y cierra abajo; haz 2 círculos por sentido con cada cadera.',
        'Durante todo el recorrido, muévete como a través de aire denso manteniendo la respiración calmada y rodeando cualquier punto de rigidez sin forzar jamás un pinzamiento.',
      ],
      breathing_and_tempo:
        'Respira de forma nasal, continua y serena por debajo de la ligera tensión abdominal sin aguantar nunca el aire. Ritmo muy lento: 5–6 segundos por cada círculo articular completo.',
      target_sensation:
        'Lubricación progresiva y control neurológico milimétrico en el borde útil de cada articulación, con esfuerzo muscular limpio y sensación de cuerpo ensamblado y despierto.',
      common_mistakes: [
        {
          error:
            'Girar la cadera, el pecho o el cuello en bloque para simular un círculo más grande.',
          correction:
            'Congela el resto del cuerpo con una ligera tensión abdominal y acepta un círculo más pequeño pero verdaderamente limpio.',
        },
        {
          error:
            'Trazar los círculos demasiado rápido atravesando puntos rígidos por pura inercia.',
          correction:
            'Reduce la velocidad a la mitad y frena justo en los ángulos más torpes para recuperar control consciente.',
        },
        {
          error:
            'Empujar a través de un pellizco articular creyendo que así se desbloquea antes.',
          correction:
            'Rodea siempre cualquier punto de pinzamiento cerrando ligeramente el radio del círculo hasta que el recorrido sea fluido e indoloro.',
        },
      ],
      stop_signal:
        'Disminuye el radio de movimiento o pasa a la siguiente articulación si contienes la respiración, el cuerpo compensa en bloque o aparece dolor agudo o chasquido doloroso.',
    },
    {
      exercise_id: 'feline-hero-seiza',
      starting_position:
        'Arrodíllate sobre césped o una esterilla acolchada con las rodillas juntas o al ancho de las caderas y los empeines planos atrás alineados con las espinillas. Siéntate despacio sobre los talones (coloca una toalla enrollada entre glúteos y talones o bajo los tobillos si hay rigidez), alarga la columna verticalmente, descansa las manos sobre los muslos y dirige la mirada al frente.',
      step_summaries: [
        'Alinea talones y reparte peso',
        'Alarga columna y suelta hombros',
        'Haz 5 respiraciones nasales',
        'Inclina atrás solo si hay margen',
        'Dobla dedos para fascia plantar',
        'Sal a cuadrupedia y moviliza pies',
      ],
      execution_steps: [
        'Comprueba que los talones permanecen alineados detrás de los isquiones sin abrirse demasiado hacia afuera y reparte el peso de forma uniforme sobre ambos empeines.',
        'Crece con la coronilla hacia el techo apilando las costillas sobre la pelvis, deja caer los hombros relajados y afloja mandíbula y cuello.',
        'Realiza 5 respiraciones nasales largas y profundas permitiendo que los empeines, tibiales anteriores y rodillas se adapten progresivamente al peso del cuerpo.',
        'Únicamente si tus rodillas se sienten completamente cómodas (en Verde), apoya las manos detrás de los pies activando los glúteos para abrir suavemente el pecho y estirar los cuádriceps sin quebrar la lumbar.',
        'Eleva ligeramente la cadera, dobla los dedos de los pies hacia dentro apoyando firme los metatarsos y vuelve a sentarte despacio sobre los talones durante 20 segundos regulando el peso con las manos si tira mucho la planta.',
        'Inclínate hacia adelante apoyando las manos en el suelo, estira una pierna atrás y luego la otra y realiza pequeños círculos de tobillo para descargar las articulaciones.',
      ],
      breathing_and_tempo:
        'Respiración nasal profunda con inhalaciones suaves de 4 segundos y exhalaciones largas de 5–6 segundos. Sostén 5 respiraciones con empeines planos y 20 segundos con los dedos flexionados.',
      target_sensation:
        'Estiramiento parejo y tolerable en empeines, tibiales, cuádriceps y arco plantar, acompañado de calma parasimpática y columna vertical sin tensión en la espalda.',
      common_mistakes: [
        {
          error:
            'Dejarse caer de golpe sobre los talones provocando dolor inmediato en rodillas o tobillos.',
          correction:
            'Usa una toalla gruesa entre glúteos y talones o apoya las manos delante para transferir el peso de forma gradual.',
        },
        {
          error:
            'Dejar que los pies se tuerzan hacia afuera en hoz colapsando la parte externa del tobillo.',
          correction:
            'Mantén los dedos largos apuntando directamente hacia atrás en prolongación natural de las espinillas.',
        },
        {
          error:
            'Aguantar el dolor agudo durante la fase de dedos doblados encogiendo hombros y respiración.',
          correction:
            'Inclina el torso hacia delante apoyando las manos sobre los muslos o el suelo para reducir el peso sobre la fascia plantar.',
        },
      ],
      stop_signal:
        'Descarga el peso hacia las manos o sal de la postura si la respiración se entrecorta, aparecen calambres en el arco del pie o sientes dolor agudo dentro de la rodilla o el tobillo.',
    },
    {
      exercise_id: 'mob-active-butterfly',
      starting_position:
        'Siéntate firme sobre ambos isquiones en el suelo (o sobre una toalla doblada si tu espalda baja se redondea). Junta las plantas de los pies frente a ti acercando los talones hacia la pelvis a una distancia cómoda, apoya las manos con suavidad sobre los tobillos sin tirar de ellos, alarga la columna hacia el techo abriendo el pecho y mira al frente.',
      step_summaries: [
        'Asienta isquiones y alarga lumbar',
        'Tira de rodillas con glúteos 5 s',
        'Mantén pecho alto sin rebotar',
        'Relaja caderas al inhalar',
        'Inclina torso largo al exhalar',
        'Incorpora columna y repite ciclo',
      ],
      execution_steps: [
        'Enraíza ambos isquiones contra el suelo e inclina ligeramente la pelvis hacia delante hasta colocar la espalda baja larga y neutra antes de activar las piernas.',
        'Al exhalar, contrae activamente los glúteos y los rotadores externos de la cadera para tirar de ambas rodillas hacia el suelo durante 5 segundos sin empujar hacia abajo con brazos ni codos.',
        'Mantén el esternón abierto, los hombros alejados de las orejas y una tensión pareja durante esos 5 segundos sin dar rebotes con las rodillas.',
        'Inhala profundo liberando la contracción activa de los glúteos mientras conservas las plantas juntas y toda la altura vertical de tu columna.',
        'Al exhalar de nuevo, inclina el pecho hacia adelante doblando desde las caderas con la espalda completamente larga hasta sentir un estiramiento limpio en ingles y aductores.',
        'Inhala regresando erguido a la vertical y encadena de 3 a 4 ciclos completos alternando contracción activa en rango final con inclinación respirada.',
      ],
      breathing_and_tempo:
        'Respira de forma fluida durante los 5 segundos de contracción activa, inhala al relajar arriba y exhala lento durante 4–5 segundos al inclinar el pecho hacia adelante. Completa 3–4 ciclos.',
      target_sensation:
        'Activación firme en la cara externa de los glúteos durante la fase activa seguida de una apertura profunda, limpia y simétrica en ingles y aductores con la espalda erguida.',
      common_mistakes: [
        {
          error:
            'Empujar agresivamente las rodillas hacia abajo con los codos o rebotar las piernas rápido.',
          correction:
            'Mantén los brazos suaves sobre los tobillos y genera todo el movimiento desde tus glúteos para construir fuerza real en el rango abierto.',
        },
        {
          error:
            'Encorvar la espalda intentando llevar la frente hacia los pies con la pelvis hundida atrás.',
          correction:
            'Siéntate sobre un cojín bajo y dirige el pecho —no la cabeza— hacia adelante manteniendo la espalda plana aunque te inclines poco.',
        },
        {
          error:
            'Pegar tanto los talones a la pelvis que las rodillas sufran presión lateral incómoda.',
          correction:
            'Adelanta los pies unos centímetros formando un rombo amplio hasta que las rodillas estén totalmente cómodas.',
        },
      ],
      stop_signal:
        'Reduce la intensidad de la contracción o detén el ciclo si la respiración se bloquea, aparece calambre en las caderas o percibes tirón doloroso en la cara interna de las rodillas.',
    },
    {
      exercise_id: 'mob-reverse-tabletop',
      starting_position:
        'Siéntate en el suelo con las rodillas flexionadas y los pies apoyados planos al ancho de tus caderas. Coloca ambas manos un palmo por detrás de la espalda al ancho de los hombros con los dedos mirando hacia atrás o ligeramente hacia afuera (usa puños firmes o paralelas si tus muñecas están sensibles), rota los hombros atrás abriendo el pecho y dirige la mirada al frente.',
      step_summaries: [
        'Abre clavículas y afirma apoyos',
        'Sube la pelvis formando una mesa',
        'Alinea cuello y activa glúteos',
        'Sostén 5 segundos arriba abierto',
        'Desciende la pelvis con control',
        'Completa 5 a 6 aperturas limpias',
      ],
      execution_steps: [
        'Inhala profundo empujando suavemente el suelo con manos y talones para acercar los omóplatos atrás, abrir las clavículas y crear espacio entre hombros y orejas.',
        'Al exhalar, presiona con fuerza el suelo con toda la planta de los pies y las manos para elevar la cadera hasta alinear rodillas, pelvis y hombros en una mesa horizontal larga.',
        'En la cima, contrae firmemente glúteos y espalda alta proyectando el pecho al techo mientras mantienes la barbilla suavemente recogida mirando hacia arriba-adelante sin dejar colgar el cuello atrás.',
        'Sostén 5 segundos respirando con fluidez mientras percibes cómo se expande toda la cadena anterior desde antebrazos y hombros hasta el abdomen y los flexores de cadera.',
        'Inhala y desciende la cadera muy despacio manteniendo los hombros rotados atrás y los codos largos hasta apoyar de nuevo los glúteos con suavidad.',
        'Descarga un instante las muñecas si hace falta y enlaza entre 5 y 6 subidas limpias manteniendo en todas la extensión completa de cadera y tórax.',
      ],
      breathing_and_tempo:
        'Inhala para abrir el pecho abajo, exhala al impulsar la pelvis a la mesa, mantén respiración nasal continua durante los 5 segundos arriba e inhala bajando despacio. Completa 5–6 repeticiones.',
      target_sensation:
        'Expansión amplia y vigorizante de pecho, deltoides anteriores, bíceps y caderas, sostenida por glúteos e isquiotibiales firmes sin compresión cervical ni lumbar.',
      common_mistakes: [
        {
          error:
            'Dejar caer la cabeza hacia atrás colgando sin control durante la pausa arriba.',
          correction:
            'Mantén el cuello largo en línea con la columna mirando al techo delante de ti como si sujetaras una fruta suave bajo la barbilla.',
        },
        {
          error:
            'Hundir los hombros hacia las orejas con el pecho cerrado y la cadera a media altura.',
          correction:
            'Rota los hombros hacia atrás antes de despegar, empuja firme contra el suelo y aprieta glúteos arriba para nivelar la pelvis.',
        },
        {
          error:
            'Forzar la extensión de las muñecas con los dedos completamente hacia atrás cuando hay rigidez.',
          correction:
            'Gira los dedos hacia afuera unos 45°, apoya sobre puños cerrados o utiliza paralelas para mantener las muñecas neutras.',
        },
      ],
      stop_signal:
        'Baja de la mesa y detén el bloque si la respiración se entrecorta, los hombros se encogen por fatiga o aparece molestia aguda en muñecas, codos o parte anterior del hombro.',
    },
  ] as const
