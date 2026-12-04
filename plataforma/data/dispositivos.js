window.CUEVA_DISP = {
  actualizado: '2026-12-04',
  estado: 'Prototipo en desarrollo · características en validación con el rebaño',
  categorias: [
    {id: 'clip', nombre: 'Clip LoRa CUEVA', icono: '🏷️', modulo: 'animal', que: 'Pieza pequeña que se engancha sobre el crotal oficial de la oreja. Mide el movimiento, la postura y la temperatura de la oreja y da la posición aproximada del animal. Se quita antes de que el animal salga a matadero o a otra explotación y se reacondiciona para un animal nuevo.'},
    {id: 'orbita', nombre: 'Neurona Órbita', icono: '📡', modulo: 'kit', que: 'El corazón del kit de arranque: recibe por radio todos los clips y sensores, procesa los datos en la propia finca y los envía a la plataforma y a la app por red móvil. Va en la nave (red eléctrica) o en un mástil con placa solar.'},
    {id: 'titan', nombre: 'Neurona Titán · punto de lectura', icono: '🎯', modulo: 'ampliacion', que: 'Punto de lectura con antenas para pasos, bebederos y la entrada de la nave: lee cada clip y el crotal al pasar y da la posición exacta en ese momento.'},
    {id: 'sonda', nombre: 'Sonda de bebedero', icono: '💧', modulo: 'ampliacion', que: 'Nivel, caudal y temperatura del agua del bebedero o depósito: avisa de falta de agua, fugas y heladas.'},
    {id: 'portera', nombre: 'Sensor de portera', icono: '🚪', modulo: 'ampliacion', que: 'Indica si una portilla o puerta de paso está abierta o cerrada.'},
    {id: 'meteo', nombre: 'Estación meteorológica', icono: '🌦️', modulo: 'ampliacion', que: 'Temperatura, humedad, viento y lluvia de la finca: sirve para interpretar la temperatura de la oreja, el calor y el frío del ganado y el estado del pasto.'}
  ],
  equipos: [
    {id: 'cueva_clip', categoria: 'clip', nombre: 'Clip LoRa CUEVA', fabricante: 'CUEVA',
     mide: ['Movimiento y actividad', 'Postura (de pie / tumbado)', 'Temperatura de la oreja (orientativa, compensada con la del aire)', 'Posición aproximada en la cobertura de las neuronas'],
     tamano: 'Unos 3,5 × 2 × 1 cm, sobre el crotal oficial', radio: 'LoRaWAN EU868 hacia las neuronas Órbita; lectura exacta al pasar por una neurona Titán',
     bateria: 'Seis años (objetivo de diseño); no se recarga', reacondicionable: true,
     notas: 'Lleva el rebaño entero, terneros incluidos (se pone al crotalar). Se retira antes de la salida del animal (destete, desvieje, matadero, venta) o tras una baja, se reacondiciona y se coloca a otro animal. La temperatura de la oreja es menos precisa que una medida interna: CUEVA la compara con la del aire y con la del propio animal y la usa como señal orientativa, junto con la actividad y la postura. Guarda las lecturas si pierde la cobertura y las envía al volver.'},
    {id: 'cueva_orbita', categoria: 'orbita', nombre: 'Neurona Órbita', fabricante: 'CUEVA', mide: [],
     radio: 'Pasarela LoRaWAN EU868 con proceso local; salida a la plataforma y a la app por red móvil (LTE)', bateria: 'Red eléctrica en la nave, o placa solar con batería en un mástil',
     notas: 'Kit de arranque: Órbita con armario y mástil, la app y la plataforma, y la instalación. Una Órbita en alto cubre los prados que ve; para cubrir más fincas se añaden Órbitas solares. Si se corta la red móvil sigue trabajando y guarda los avisos.'},
    {id: 'cueva_titan', categoria: 'titan', nombre: 'Neurona Titán con antenas', fabricante: 'CUEVA', mide: ['Lectura del clip y del crotal electrónico al pasar'],
     radio: 'Antenas de corto alcance en el paso; datos a la Órbita', bateria: 'Red eléctrica en la nave o placa solar',
     notas: 'En pasos, bebederos y la entrada de la nave: confirma qué animal entra o sale de cada prado y cuándo, con la posición exacta. Refuerza las estancias y los certificados de pastoreo y sirve para el embarque.'},
    {id: 'cueva_sonda', categoria: 'sonda', nombre: 'Sonda de bebedero', fabricante: 'CUEVA', mide: ['Nivel', 'Caudal', 'Temperatura del agua'], radio: 'LoRaWAN EU868', bateria: 'Batería de larga duración o placa solar',
     notas: 'Compara el consumo con el que corresponde a los animales del prado: avisa si no entra agua, si hay fuga o riesgo de helada.'},
    {id: 'cueva_portera', categoria: 'portera', nombre: 'Sensor de portera', fabricante: 'CUEVA', mide: ['Portera abierta / cerrada'], radio: 'LoRaWAN EU868', bateria: 'Pila de larga duración',
     notas: 'Avisa de porteras abiertas con animales dentro.'},
    {id: 'cueva_meteo', categoria: 'meteo', nombre: 'Estación meteorológica', fabricante: 'CUEVA', mide: ['Temperatura del aire', 'Humedad', 'Viento', 'Lluvia'], radio: 'LoRaWAN EU868', bateria: 'Placa solar con batería',
     notas: 'Da la temperatura del aire con la que se compensa la de la oreja y el índice de temperatura y humedad del ganado.'}
  ],
  arquitectura: {
    resumen: 'Cada animal lleva un clip LoRa CUEVA sobre su crotal. Las neuronas Órbita reciben a todos los clips y sensores, procesan en la finca y envían a la plataforma y a la app por red móvil. Con eso CUEVA sabe en qué prado está cada animal (posición aproximada, de decenas a cientos de metros según cuántas Órbitas lo oyen), avisa si sale de su prado, si está caído o quieto, si baja su actividad, de celos y de partos próximos, y reconstruye las estancias para los certificados de pastoreo. Los puntos de lectura Titán dan la lectura exacta en pasos, bebederos y la nave. Sondas de bebedero, sensores de portera y la estación meteorológica completan la vigilancia de la finca.',
    kit: 'Kit de arranque: una neurona Órbita (en la nave) con armario y mástil, la app y la plataforma, y la instalación, más los clips de los animales que se quieran vigilar. Después se amplía por módulos.',
    elementos: [
      {categoria: 'clip', papel: 'Uno por animal, terneros incluidos, sobre el crotal oficial.'},
      {categoria: 'orbita', papel: 'Una en la nave (kit de arranque); una solar por cada finca o pasto lejano que no vea la primera.'},
      {categoria: 'titan', papel: 'En la entrada de la nave y en los pasos o bebederos por donde pasa el ganado cada día.'},
      {categoria: 'sonda', papel: 'En cada bebedero.'},
      {categoria: 'portera', papel: 'En las porteras de los pasos.'},
      {categoria: 'meteo', papel: 'Una en la base.'}
    ]
  }
};
