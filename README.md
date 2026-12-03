# F1 Dashboard

Dashboard de Fórmula 1 (en inglés) con clasificaciones, escenarios de título, calendario, fichas de carrera y estadísticas de pilotos y constructores. Datos en vivo de [Jolpica F1](https://api.jolpi.ca/ergast/f1) (compatible con Ergast), sin base de datos ni API keys obligatorias.

Demo: [f1-dashboard.gabrielcutas.com](https://f1-dashboard.gabrielcutas.com/)

## Stack

- Next.js 16 (App Router) + React 19 + TypeScript
- Tailwind CSS v4 + shadcn/ui (Base UI)
- Recharts
- Biome + Vitest
- Docker (imagen en GHCR construida por GitHub Actions)

## Fuentes de datos

- [Jolpica F1](https://api.jolpi.ca/ergast/f1) (CC BY-NC-SA 4.0, uso no comercial): clasificaciones, calendario, resultados, clasificación, paradas y vueltas. Caché en servidor y aviso propio cuando se alcanza el límite de peticiones.
- [OpenF1](https://openf1.org) (CC BY-NC-SA 4.0, uso no comercial): datos de carrera adicionales para el análisis (opcional, nunca rompe la página). Las radios de equipo son © Formula 1 y solo se enlazan.
- [Open-Meteo](https://open-meteo.com) (CC BY 4.0; API gratuita solo para uso no comercial): pronóstico del tiempo del fin de semana.
- [TheSportsDB](https://www.thesportsdb.com): fotos de pilotos, solo las que marca como Creative Commons y siempre con su atribución.
- [bacinger/f1-circuits](https://github.com/bacinger/f1-circuits) (MIT): trazados de circuito, dibujados como SVG propio.

## Funcionalidad

- **Inicio**: cuenta atrás para la próxima carrera, podio de la última, top 5 de pilotos y constructores y progresión de puntos.
- **Clasificación**: pilotos y constructores, con selector de temporada (1950–actualidad) y gráfica de progresión.
- **Escenarios**: quién sigue vivo matemáticamente por el título, qué necesita el líder y simulador de la próxima carrera.
- **Calendario**: una tarjeta por carrera agrupada por meses; cada una abre la ficha del circuito.
- **Ficha de carrera/circuito**: trazado, resultados, análisis de la clasificación, posiciones ganadas y perdidas, paradas en boxes, vuelta rápida y velocidad media, gráficas de vueltas, pronóstico del tiempo, enlace de entradas y exportación del fin de semana a `.ics`.
- **Piloto**: perfil con foto, resultados de la temporada, totales de toda su carrera, progresión y comparativa con su compañero.
- **Constructor**: pilotos, puntos, resultados de la temporada y fiabilidad (abandonos por causa).
- **Buscador global** de pilotos, constructores y circuitos con autocompletado (`/` o ⌘K).
- **FAQ** con el sistema de puntuación e imagen Open Graph con el top 5 de pilotos.

## Comandos

```bash
npm install
npm run dev            # desarrollo
npm run build          # build de producción
npm run start          # servidor de producción
npm run typecheck      # tipos
npm run lint           # Biome
npm run format         # Biome (write)
npm test               # Vitest
npm run build:layouts  # regenera los trazados de circuito (necesita red)
```

## Variables de entorno

| Variable | Obligatoria | Uso |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | No | Dominio público para las imágenes Open Graph. Se fija al construir; por defecto, el de producción. |
| `THESPORTSDB_API_KEY` | No | Clave propia de TheSportsDB; sin ella se usa la gratuita compartida. |

## Despliegue

Cada push a `main` construye la imagen `ghcr.io/bgabrielc/f1-dashboard` (privada) con GitHub Actions. El servidor la ejecuta detrás de un proxy inverso; la caché de datos vive en `/app/.next/cache`, que conviene montar como volumen.

## Licencia y avisos

El código está bajo licencia [MIT](LICENSE). Los datos, imágenes y marcas que muestra la app pertenecen a sus dueños y mantienen sus propias condiciones: ver [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Proyecto no oficial de aficionado, sin relación con las empresas de Formula 1. F1, FORMULA ONE, FORMULA 1, FIA FORMULA ONE WORLD CHAMPIONSHIP, GRAND PRIX y las marcas relacionadas son marcas registradas de Formula One Licensing B.V.
