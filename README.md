# Conteo Limonium

App web para estimar a cuántas semanas se puede cortar un tallo de Limonium según el punto fenológico observado en el conteo.

## Uso

Abra `index.html` en el navegador (no necesita instalación ni servidor).

1. Escoja la variedad, la fecha del conteo o la semana.
2. Toque el punto fenológico observado (mini, medio, pequeño, espiga, rayando color, café).
3. La app muestra las semanas que faltan, la fecha y la semana ISO de corte.
4. En "Conteo por bloque" registre los tallos por bloque y punto para ver la proyección de tallos por semana de corte. "Copiar para Excel" copia los registros.

## Datos (Flores Ubaté S.A.S)

| Punto | Splendid tarjeta 1.1 | Splendid anterior | Misty Blue | Misty White |
|---|---|---|---|---|
| Punto mini | 60 d · 8 sem | 60 d · 8,5 sem | 64 d · 8,5 sem | 60 d · 8,5 sem |
| Punto medio | 58 d · 7,7 sem | 56 d · 8 sem | 60 d · 8 sem | 56 d · 8 sem |
| Punto pequeño | 52 d · 7 sem | 49 d · 7 sem | 52 d · 7,5 sem | 49 d · 7 sem |
| Punto espiga | 45 d · 6 sem | 38 d · 6,3 sem | 42 d · 6 sem | 38 d · 5,5 sem |
| Rayando color | 36 d · 5 sem | 28 d · 4 sem | 32 d · 4,5 sem | 28 d · 4 sem |
| Punto café | 20 d · 2,6 sem | 21 d · 3 sem | 25 d · 3,5 sem | 20 d · 3 sem |

Por defecto la fecha de corte se calcula con los días; hay un botón para usar las semanas de la tarjeta. Semanas numeradas según ISO (lunes a domingo). Los registros se guardan solo en el navegador.

## Plano de siembra y camas piloto

`scripts/convertir_siembra.py` convierte el Excel del plano de siembra en `datos/siembra.js`, que la app carga para listar las camas piloto de cada bloque.

```
python scripts/convertir_siembra.py "Siembra Actual.xlsx"
```

Cada nave tiene 2 camas piloto (columna `Piloto`), donde se muestrean las plantas. Por cada punto fenológico se suman los tallos de las plantas muestreadas y se extrapolan a la nave:
`tallos estimados = tallos contados ÷ plantas muestreadas (10 por defecto) × plantas de la nave`.
Sin `datos/siembra.js` la app funciona con la lista fija de bloques y sin extrapolación.

## Operario y base central (Vercel)

- `https://conteo-limonium.vercel.app/` → vista del operario: pestañas **Conteo** y **Falta por contar**.
- `https://conteo-limonium.vercel.app/central` → base central con toda la información (PIN).
- Los conteos se guardan en `api/conteos.js` (función de Vercel) sobre Upstash Redis (base `upstash-kv-byzantine-prism`, plan gratuito, conectada al proyecto). Variables: `KV_REST_API_URL`, `KV_REST_API_TOKEN`.
- La central se actualiza cada 15 s. Si el celular no tiene señal, los registros quedan en cola y se envían después.

## Plano de siembra compartido con Conteo Statice

En la central (con el PIN abierto) hay una sección **Plano de siembra**: elija el Excel y toque **Guardar y actualizar** (PIN de la central). Se guarda un plano por cada flor de la columna *Flor*; los teléfonos lo detectan en menos de 15 segundos y muestran el aviso **Actualizar**.

Para que subir el plano en Limonium también actualice Statice (y al revés), conecte los dos proyectos de Vercel a la **misma** base de Upstash. Los conteos no se mezclan: Limonium usa la clave `conteos` y Statice `statice:conteos`. El plano va en `plano:limonium` y `plano:statice`.

`plano.js` y `api/plano.js` son los mismos archivos del repositorio CONTEO-STATICE (solo cambia el PIN por defecto, `2027`, que se puede cambiar con la variable `PLANO_PIN`). `datos/siembra.js` queda como respaldo.
