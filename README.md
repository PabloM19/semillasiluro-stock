# Stock interno · Semillas Iluro

Adaptación independiente de la maqueta Baby Plant en Next.js y React. La web y el portal de compras de Iluro aportan la marca, el estilo y una selección del catálogo. La aplicación conserva los módulos de Baby Plant para inventario, recepción, movimientos, reservas, ubicaciones, informes y ajustes.

## Vista previa

```sh
npm ci
npm run dev -- --port 3020
```

En [http://127.0.0.1:3020](http://127.0.0.1:3020), usa un correo válido y una contraseña inventada para la demo. Necesita Node 22. Los cambios de stock se conservan en el almacenamiento local de ese navegador. La base incluye 39 referencias públicas de Iluro y sus fotos, y el filtro recoge las 14 familias de la web. Semillas Iluro es el proveedor de referencia.

El panel abre en Resumen. El menú lateral se puede contraer en escritorio y abrir desde la cabecera en móvil.

La guía reutilizable está en [Guía de estilo de Semillas Iluro](docs/GUIA-ESTILO-SEMILLAS-ILURO.md).

## Datos y operativa

- Los nombres, las familias y las referencias proceden del catálogo del rediseño. El stock inicial, los lotes, las ubicaciones operativas y las reservas de partida son de demostración.
- Las entradas, las reservas y los movimientos modifican los lotes y el disponible. Un albarán de prueba permite ensayar la recepción. Los documentos se procesan en el navegador. El ejemplo usa un formato ficticio y el reconocimiento de albaranes reales requerirá validación con documentos autorizados.
- El acceso y los perfiles sirven para probar la interfaz. Operar con datos reales requerirá autenticación, almacenamiento compartido y conexión con los sistemas de la empresa. Algunos apartados heredados, como los informes históricos y la gestión de usuarios, conservan su carácter de maqueta.
- El proyecto se entrega separado y sin los documentos comerciales ni el historial Git de Baby Plant.

## Archivos

- `app/iluro-stock.css` contiene los tokens, cabecera, navegación, estados y estilo de la interfaz.
- `lib/iluro-catalogue.json` contiene la selección de catálogo, las familias y la fuente de cada referencia.
- `lib/demo-data.ts` contiene el proveedor y el estado inicial de la demostración.
- `lib/stock-workspace.ts` contiene las operaciones y la persistencia local.
- `public/iluro` contiene la marca, la fuente, las imágenes y el albarán ficticio. Se puede regenerar el albarán con `npm run generate:albaran`.

Para comprobar tipos y compilación, ejecuta `npx tsc --noEmit` y `npm run build`.
