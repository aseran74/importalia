<img width="1913" height="921" alt="Caratula" src="https://github.com/user-attachments/assets/487e5c76-3f2c-4826-8077-58a671852f0d" />


# Importalia

Importalia es una plataforma para importar productos desde China en grupo, compartiendo costes de contenedor, gestión aduanera y validación de producto antes de comprar a ciegas.

La idea es sencilla: una campaña agrupa compradores interesados en el mismo producto, reparte los costes de importación entre todos y muestra señales de confianza como validación por tester/ojeador, valoración del vendedor, ratio de recompra y progreso del grupo.

## Qué Problema Resuelve

Comprar barato en China no siempre significa importar barato. Cuando una persona compra sola, el envío, los aranceles, la gestión y el riesgo de calidad pueden disparar el coste real.<img width="1115" height="913" alt="Campaña" src="https://github.com/user-attachments/assets/d6214445-538f-47bd-8101-851f120c848f" />


Importalia convierte esa compra individual en una compra conjunta:

- El coste logístico se reparte entre compradores.
- Cada campaña muestra el mínimo necesario para activar el pedido.
- El producto puede validarse antes de cerrar la compra.
- El usuario ve costes, plazos y estado de la campaña de forma transparente.

## Funcionalidades

- Landing page pública con propuesta de valor, explicación del proceso y CTA.
- Dashboard oscuro de campañas con filtros, búsqueda, ordenación y cards visuales.
- Creación de campañas con datos de producto, proveedor, importación y contacto comercial en España.
- Desglose de costes: logística, IVA, aranceles y certificaciones.
- Información del vendedor: rating, comentarios, ratio de recompra y validación de ojeador.
- Flujo para unirse a una campaña indicando unidades y dirección de entrega.
- Autenticación con email y Google.
- Persistencia de campañas, usuarios, pedidos y direcciones en InsForge.

## Stack

- Vue 3
- Vite
- TypeScript
- Pinia
- Vue Router
- Tailwind CSS
- InsForge como backend Postgres/BaaS

## Estructura Principal

```text
src/
  features/
    auth/        Autenticación, login, registro y direcciones
    campaigns/   Campañas, formularios, listado y detalle
    landing/     Landing page pública
    orders/      Pedidos y unión a campañas
  services/      Cliente InsForge y acceso a datos
  shared/        Componentes, composables y utilidades comunes
  types/         Tipos TypeScript del dominio
migrations/      Migraciones SQL de InsForge
public/images/   Assets visuales de la landing y marca
```

## Puesta En Marcha

Instala dependencias:

```bash
npm install
```

Crea tu archivo local de entorno a partir del ejemplo:

```bash
cp .env.example .env.local
```

Configura las variables:

```env
VITE_INSFORGE_URL=https://tu-proyecto.insforge.app
VITE_INSFORGE_ANON_KEY=tu-clave-publica
VITE_APP_NAME=Importalia
VITE_APP_URL=http://localhost:5173
```

Arranca el entorno de desarrollo:

```bash
npm run dev
```

Compila para producción:

```bash
npm run build
```

## Backend

El proyecto usa InsForge como backend. Las migraciones SQL viven en `migrations/` e incluyen:

- Esquema inicial de usuarios, campañas, pedidos y direcciones.
- Costes de importación desglosados por campaña.
- Información ampliada del vendedor.
- Ratio de recompra.
- Contacto del responsable de ventas en España.

No subas claves reales al repositorio. Los archivos `.env.local`, `.insforge/` y `.cursor/mcp.json` están ignorados porque pueden contener credenciales.

## Estado Del Proyecto

Importalia está en fase MVP funcional:

- La landing ya comunica la propuesta de valor.
- El dashboard permite explorar campañas.
- El formulario de creación cubre la información clave de importación.
- La base de datos ya soporta costes, validación y datos comerciales.

## Visión

Importalia quiere ser el punto de encuentro entre compradores particulares y productos de fábrica, haciendo que importar desde China sea más accesible, más transparente y menos arriesgado.
