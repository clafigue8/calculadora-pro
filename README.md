<img src="icons/icon-192.png" width="96" alt="Logo de Calculadora pro">

# Calculadora pro

Calculadora científica web pensada primero para iPhone, con aspecto de calculadora gráfica.

## Qué incluye

- **Modo normal (Calcular):** escritura natural con fracciones, raíces y potencias; ecuaciones con x resueltas paso a paso; desarrollo de expresiones; números complejos en forma a+bi, a+jb y polar (∠); integrales definidas, derivadas, sumatorias, productorias y límites; grados y radianes; memoria e historial.
- **Ecuaciones:** polinomios con raíces complejas y sistemas lineales.
- **Matrices:** hasta 8 matrices (A a H) de hasta 8×8, reales o complejas; operaciones escritas como en papel (A·B + C⁻¹ − 2D, Aᵀ·C, det(A)·C, A − 3I), determinante, inversa, transpuesta, rango, RREF y valores propios.
- **Métodos numéricos:** formularios para ingresar los datos y ver el resultado y la tabla de iteraciones.
- **Circuitos:** análisis de mallas y nodos en DC y AC fasorial.
- **Gráficas:** 2D y 3D.
- **Física:** constantes físicas, fórmulas que despejan la incógnita y Lagrangiano (L = T − V y ecuaciones de Euler-Lagrange con pasos).
- **Colores:** 7 temas y color por tipo de tecla, desde MENÚ.
- **Mis datos (.cpro):** en MENÚ, exportar e importar cálculos, matrices, Ans, memoria y documentos en el mismo formato de la calculadora física, o importar desde el QR que muestra la calculadora física.

## Uso

Ábrela en https://clafigue8.github.io/calculadora-pro/. Necesita internet para cargar math.js.

En iPhone, ábrela en Safari, toca Compartir y luego "Agregar a pantalla de inicio" para tenerla como app con su ícono.

## Estructura

- `src/` contiene los módulos de JavaScript y `shell.html`.
- `build.py` une todo en `index.html`: `python3 build.py`.
- `icons/` tiene el logo en SVG y PNG, y `manifest.webmanifest` la describe como app.

## Créditos

Usa [math.js](https://mathjs.org) 12.4.2 (licencia Apache 2.0), cargada desde jsDelivr, y [jsQR](https://github.com/cozmo/jsQR) 1.4.0 (licencia Apache 2.0) para leer el QR de la calculadora física; se carga solo cuando se usa.

## Derechos

© 2026 Claudia Isabel Figueroa. Todos los derechos reservados. Ver [AVISO.md](AVISO.md).
