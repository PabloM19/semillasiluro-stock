# Stock interno · Semillas Iluro

Adaptación independiente de la maqueta Baby Plant en Next.js y React. La web y el portal de compras de Iluro aportan la marca, el estilo y una selección del catálogo. La aplicación conserva los módulos de Baby Plant para existencias, entradas por lote, movimientos, pedidos profesionales, zonas de almacén e informes.

## Vista previa

```sh
npm ci
npm run dev -- --port 3020
```

En [http://127.0.0.1:3020](http://127.0.0.1:3020), usa un correo válido y una contraseña inventada para la demo. Necesita Node 22. Los cambios de stock se conservan en el almacenamiento local de ese navegador. La base incluye 39 referencias públicas de Iluro y sus fotos, y el filtro recoge las 14 familias de la web. Semillas Iluro es el proveedor de referencia.

El panel abre en Resumen. El menú lateral se puede contraer en escritorio y abrir desde la cabecera en móvil.

La guía reutilizable está en [Guía de estilo de Semillas Iluro](docs/GUIA-ESTILO-SEMILLAS-ILURO.md).

## Operativa de la maqueta

- **Catálogo.** Las familias, referencias, productos y formatos vienen del catálogo del rediseño. Las zonas son una propuesta para la maqueta, con fotos de catálogo e instalaciones de Iluro. La preparación y la expedición se operan desde Pedidos B2B. Las existencias, los lotes y los pedidos iniciales son de demostración.
- **Pedidos B2B.** Un pedido admite varias referencias. Al reservarlo baja la disponibilidad. Al expedirlo bajan el stock físico y el reservado. Al cancelarlo se libera el reservado. Cada operación queda en Movimientos.
- **Entradas de stock.** Registra el alta manual por referencia, lote y ubicación. Puedes importar desde un albarán como paso opcional. El archivo de prueba usa un formato ficticio.
- **Alcance.** El acceso y los perfiles sirven para probar la interfaz. El stock se guarda en el navegador. La conexión con el portal de compras, los datos compartidos y la operativa real requerirán integración.
- El punto de retorno anterior al cambio de operativa es el commit local `40dcc6b`.

## Archivos

- `app/iluro-stock.css` contiene los tokens, cabecera, navegación, estados y estilo de la interfaz.
- `lib/iluro-catalogue.json` contiene la selección de catálogo, las familias y la fuente de cada referencia.
- `lib/demo-data.ts` contiene el proveedor y el estado inicial de la demostración.
- `lib/stock-workspace.ts` contiene las operaciones y la persistencia local.
- `public/iluro` contiene la marca, la fuente, las imágenes y el albarán ficticio. Se puede regenerar el albarán con `npm run generate:albaran`.

Para comprobar tipos y compilación, ejecuta `npx tsc --noEmit` y `npm run build`.
