const groups = {
  Collares: [
    ['Collar Contorno (circonita)',6500], ['Collar Diamante (circonita)',9200],
    ['Collar Girasol (circonita)',6000], ['Collar Cruz (acero)',8000],
    ['Collar Doble forma V',8500], ['Collar Luna',6500], ['Collar Cruz (circonita)',7000],
    ['Collar Flor (circonita)',7500], ['Collar Ruedas Incrustadas (circonita)',10000],
    ['Collar Trébol Blanco',7500], ['Collar Trébol Rojo',7500], ['Collar 3 Corazones',7000],
    ['Collar Trébol',7500], ['Cadena de acero simple',4000]
  ],
  Llaveros: [
    ['Llavero Conejo',2000], ['Llavero Gato (clásico)',1500], ['Llavero Corazón',1000],
    ['Llavero Gato Cartoon',2000], ['Llavero Chupetín',2000], ['Llavero Flor Amarilla',1000],
    ['Llavero Happy Face',2000], ['Llavero Margarita',1000], ['Llavero Perro Salchicha',2000],
    ['Llavero Trébol',1000], ['Llavero Mariposa con Margarita',2000], ['Llavero Polillas',2000],
    ['Llavero Vaquita de San Antonio con Margarita',2000], ['Llavero Perro (variado)',2000],
    ['Llavero Tortuguita',1000], ['Llaveros Ballena',1500], ['Llaveros Océano',1500]
  ],
  Aros: [
    ['Aritos corazón',2000], ['Aritos mariposa con glitter',2500], ['Aros trébol de acero',3500],
    ['Aros colgantes',3000], ['Aros Trébol Blanco',4500], ['Aros Trébol Rojo',4500], ['Aros Trébol',4500]
  ],
  Pulseras: [['Pulsera Trébol Blanco',5500], ['Pulsera Trébol Rojo',5500], ['Pulsera Trébol',5500]],
  Otros: [['Anillos',2000], ['Conjunto Trébol',16000]]
};

// Cargar las existencias reales por producto antes de usar el catálogo con clientes.
export const products = Object.entries(groups).flatMap(([category, items]) =>
  items.map(([name, price, stock], index) => {
    const id = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '');
    return {
      id, category, name, price, stock: stock ?? [3, 1, 4, 2][index % 4],
      imagen: '/imagenes/catalogo.jpg',
      sku: 'BISHU-' + id.toUpperCase()
    };
  })
);
