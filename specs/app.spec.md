# GroupBuy China — App Spec v1.0
> Plataforma de compras conjuntas desde China a España
> Stack: Vue 3 + Vite + TypeScript + Pinia + Tailwind + Capacitor + InsForge
> Última actualización: 2025-06

---

## 1. Concepto de producto

GroupBuy China permite a usuarios españoles organizarse para comprar productos directamente de proveedores chinos (AliExpress, 1688, Alibaba) a precios de mayorista. Un **organizador** crea una campaña con el link del producto y el precio por unidad. Los **compradores** se unen indicando cuántas unidades quieren. Cuando se alcanza el mínimo de pedido, la campaña se activa y el organizador coordina el pedido con el proveedor.

### Propuesta de valor
- Precio de mayorista sin ser empresa importadora
- El organizador gestiona la relación con el proveedor
- Transparencia total del proceso: de campaña a entrega en mano

---

## 2. Roles de usuario

| Rol | Descripción |
|-----|-------------|
| `buyer` | Se une a campañas existentes, hace pedidos, sigue su envío |
| `organizer` | Crea campañas, gestiona relación con proveedor, coordina envío |
| `admin` | Panel de administración, modera campañas, gestión de disputas |

Un usuario puede ser buyer y organizer simultáneamente.

---

## 3. Entidades y tipos TypeScript

### 3.1 User
```typescript
interface User {
  id: string
  email: string
  name: string
  phone?: string
  avatar?: string
  roles: UserRole[]
  addresses: Address[]
  rating?: number           // valoración como organizador (0-5)
  totalOrders: number
  createdAt: Date
  updatedAt: Date
}

type UserRole = 'buyer' | 'organizer' | 'admin'

interface Address {
  id: string
  label: string             // "Casa", "Trabajo"
  street: string
  city: string
  postalCode: string
  province: string
  country: string           // default: 'ES'
  isDefault: boolean
}
```

### 3.2 Supplier (Proveedor)
```typescript
interface Supplier {
  id: string
  name: string
  platform: SupplierPlatform
  country: 'CN' | 'TW' | 'HK'
  contactInfo: {
    wechat?: string
    whatsapp?: string
    email?: string
    alibabaUrl?: string
  }
  minOrderValue: number     // en EUR
  avgShippingDays: number   // días de China a España
  shippingMethods: ShippingMethod[]
  rating?: number
  verifiedBy?: string       // admin userId que lo verificó
  createdAt: Date
}

type SupplierPlatform = 'aliexpress' | '1688' | 'alibaba' | 'temu' | 'direct'

interface ShippingMethod {
  id: string
  name: string              // "ePacket", "DHL Express", "Sea Freight"
  estimatedDays: number
  pricePerKg: number        // en EUR
  trackingAvailable: boolean
}
```

### 3.3 Campaign (Campaña de compra)
```typescript
interface Campaign {
  id: string
  title: string
  description: string
  images: string[]
  productUrl: string        // link AliExpress / 1688 / Alibaba
  category: CampaignCategory

  // Precios
  unitPriceEur: number      // precio por unidad en EUR (incluye gastos)
  unitPriceCny?: number     // precio original en yuanes (referencia)
  shippingIncluded: boolean
  customsDutyIncluded: boolean

  // Mínimos y estado
  minUnits: number
  maxUnits?: number         // límite opcional
  currentUnits: number      // suma de todas las orders activas

  // Tiempos
  deadline: Date            // fecha límite para unirse
  estimatedDelivery?: Date  // estimación de llegada a España

  // Estado
  status: CampaignStatus

  // Relaciones
  organizerId: string
  organizer?: User
  supplierId?: string
  supplier?: Supplier
  orders?: Order[]

  // Logística
  shippingMethod?: string
  trackingNumber?: string

  // Metadatos
  tags: string[]
  featured: boolean
  createdAt: Date
  updatedAt: Date
}

type CampaignStatus =
  | 'draft'       // borrador, solo visible para organizador
  | 'open'        // abierta, los buyers pueden unirse
  | 'funded'      // mínimo alcanzado, pendiente de pago al proveedor
  | 'ordered'     // pedido realizado al proveedor
  | 'shipped'     // en tránsito desde China
  | 'in_customs'  // en aduana española
  | 'distributing'// llegó a España, organizador distribuyendo
  | 'delivered'   // todos los pedidos entregados
  | 'cancelled'   // cancelada (sin mínimo o por el organizador)
  | 'disputed'    // con incidencia abierta

type CampaignCategory =
  | 'electronics'
  | 'clothing'
  | 'home'
  | 'beauty'
  | 'toys'
  | 'sports'
  | 'automotive'
  | 'tools'
  | 'food'
  | 'other'
```

### 3.4 Order (Pedido individual dentro de una campaña)
```typescript
interface Order {
  id: string
  campaignId: string
  campaign?: Campaign
  userId: string
  user?: User

  quantity: number
  unitPrice: number         // precio fijado al momento de unirse
  subtotal: number          // quantity * unitPrice
  shippingFee: number       // si aplica envío individual
  total: number

  status: OrderStatus

  paymentStatus: PaymentStatus
  paymentMethod?: string
  paymentDate?: Date

  shippingAddressId: string
  shippingAddress?: Address
  trackingNumber?: string   // puede ser el de la campaña o individual

  notes?: string            // notas del comprador al organizador

  createdAt: Date
  updatedAt: Date
}

type OrderStatus =
  | 'pending'       // se unió pero campaña aún no funded
  | 'confirmed'     // campaña funded, pedido confirmado
  | 'paid'          // el buyer ha pagado al organizador
  | 'shipped'       // en camino al buyer
  | 'delivered'     // entregado
  | 'cancelled'
  | 'refunded'

type PaymentStatus = 'unpaid' | 'pending' | 'paid' | 'refunded'
```

### 3.5 DTOs para InsForge
```typescript
// Campaigns
interface CreateCampaignDTO {
  title: string
  description: string
  productUrl: string
  category: CampaignCategory
  unitPriceEur: number
  minUnits: number
  maxUnits?: number
  deadline: string          // ISO string
  shippingIncluded: boolean
  customsDutyIncluded: boolean
  supplierId?: string
  tags?: string[]
}

interface UpdateCampaignDTO extends Partial<CreateCampaignDTO> {
  status?: CampaignStatus
  trackingNumber?: string
  estimatedDelivery?: string
  images?: string[]
}

// Orders
interface CreateOrderDTO {
  campaignId: string
  quantity: number
  shippingAddressId: string
  notes?: string
}

interface UpdateOrderStatusDTO {
  status: OrderStatus
  paymentStatus?: PaymentStatus
  trackingNumber?: string
}
```

---

## 4. Estructura de carpetas

```
src/
├── types/                        # Todos los tipos TypeScript
│   ├── user.types.ts
│   ├── campaign.types.ts
│   ├── order.types.ts
│   └── supplier.types.ts
│
├── services/                     # Llamadas a InsForge API (una por entidad)
│   ├── api.service.ts            # base fetch wrapper con auth headers
│   ├── auth.service.ts
│   ├── campaign.service.ts
│   ├── order.service.ts
│   ├── supplier.service.ts
│   └── upload.service.ts
│
├── features/
│   ├── auth/
│   │   ├── components/
│   │   │   ├── LoginForm.vue
│   │   │   └── RegisterForm.vue
│   │   ├── store/
│   │   │   └── useAuthStore.ts
│   │   └── views/
│   │       ├── LoginView.vue
│   │       └── RegisterView.vue
│   │
│   ├── campaigns/
│   │   ├── components/
│   │   │   ├── CampaignCard.vue       # tarjeta con progress bar
│   │   │   ├── CampaignList.vue
│   │   │   ├── CampaignFilters.vue
│   │   │   ├── CampaignStatusBadge.vue
│   │   │   ├── CampaignProgress.vue   # barra unidades actuales/mínimo
│   │   │   └── CampaignForm.vue       # crear/editar campaña
│   │   ├── store/
│   │   │   └── useCampaignStore.ts
│   │   └── views/
│   │       ├── CampaignsView.vue      # listado público
│   │       ├── CampaignDetailView.vue
│   │       ├── CreateCampaignView.vue
│   │       └── MyCampaignsView.vue    # campañas del organizador
│   │
│   ├── orders/
│   │   ├── components/
│   │   │   ├── OrderCard.vue
│   │   │   ├── JoinCampaignModal.vue  # seleccionar unidades + dirección
│   │   │   └── OrderTimeline.vue      # estados del pedido visual
│   │   ├── store/
│   │   │   └── useOrderStore.ts
│   │   └── views/
│   │       ├── MyOrdersView.vue
│   │       └── OrderDetailView.vue
│   │
│   ├── suppliers/
│   │   ├── components/
│   │   │   └── SupplierCard.vue
│   │   ├── store/
│   │   │   └── useSupplierStore.ts
│   │   └── views/
│   │       └── SuppliersView.vue
│   │
│   └── admin/
│       ├── components/
│       │   ├── AdminCampaignTable.vue
│       │   └── AdminUserTable.vue
│       └── views/
│           ├── AdminDashboardView.vue
│           ├── AdminCampaignsView.vue
│           └── AdminUsersView.vue
│
├── shared/
│   ├── composables/
│   │   ├── useToast.ts
│   │   ├── useConfirm.ts
│   │   ├── usePagination.ts
│   │   ├── useCountdown.ts          # countdown para deadline campaña
│   │   └── useCurrencyFormat.ts     # formatear EUR / CNY
│   ├── components/
│   │   ├── AppButton.vue
│   │   ├── AppModal.vue
│   │   ├── AppInput.vue
│   │   ├── AppBadge.vue
│   │   ├── AppProgressBar.vue
│   │   ├── AppAvatar.vue
│   │   └── AppSkeleton.vue
│   └── utils/
│       ├── date.utils.ts
│       ├── currency.utils.ts
│       └── validation.utils.ts
│
├── router/
│   └── index.ts
│
├── stores/
│   └── useAppStore.ts             # estado global (tema, notificaciones)
│
└── main.ts
```

---

## 5. Rutas (Vue Router)

```typescript
// Públicas
/                          → redirect a /campaigns
/campaigns                 → CampaignsView (listado)
/campaigns/:id             → CampaignDetailView
/login                     → LoginView
/register                  → RegisterView

// Autenticadas (requieren login)
/my-orders                 → MyOrdersView
/my-orders/:id             → OrderDetailView
/my-campaigns              → MyCampaignsView (organizador)
/my-campaigns/create       → CreateCampaignView
/my-campaigns/:id/edit     → EditCampaignView
/profile                   → ProfileView
/profile/addresses         → AddressesView

// Admin
/admin                     → AdminDashboardView
/admin/campaigns           → AdminCampaignsView
/admin/users               → AdminUsersView
/admin/suppliers           → SuppliersView
```

---

## 6. Stores Pinia

### useCampaignStore
```typescript
// Estado
campaigns: Campaign[]
currentCampaign: Campaign | null
filters: CampaignFilters
pagination: PaginationState
loading: boolean
error: string | null

// Actions
fetchCampaigns(filters?: CampaignFilters): Promise<void>
fetchById(id: string): Promise<void>
create(dto: CreateCampaignDTO): Promise<Campaign>
update(id: string, dto: UpdateCampaignDTO): Promise<void>
updateStatus(id: string, status: CampaignStatus): Promise<void>
cancel(id: string): Promise<void>

// Getters
openCampaigns: Campaign[]
fundedCampaigns: Campaign[]
campaignsByCategory: (cat: CampaignCategory) => Campaign[]
```

### useOrderStore
```typescript
// Estado
myOrders: Order[]
currentOrder: Order | null
loading: boolean
error: string | null

// Actions
fetchMyOrders(): Promise<void>
fetchById(id: string): Promise<void>
joinCampaign(dto: CreateOrderDTO): Promise<Order>
cancelOrder(id: string): Promise<void>
// (admin/organizer)
updateOrderStatus(id: string, dto: UpdateOrderStatusDTO): Promise<void>
```

### useAuthStore
```typescript
// Estado
user: User | null
token: string | null
isAuthenticated: boolean
loading: boolean

// Actions
login(email: string, password: string): Promise<void>
register(data: RegisterDTO): Promise<void>
logout(): void
refreshToken(): Promise<void>
updateProfile(data: Partial<User>): Promise<void>
```

---

## 7. Servicios InsForge

### api.service.ts (base)
```typescript
// Toda llamada incluye Authorization: Bearer {token}
// Base URL desde import.meta.env.VITE_INSFORGE_URL
// Manejo de errores centralizado: 401 → logout, 500 → toast error
```

### campaign.service.ts
```typescript
getAll(filters: CampaignFilters): Promise<PaginatedResponse<Campaign>>
getById(id: string): Promise<Campaign>
create(dto: CreateCampaignDTO): Promise<Campaign>
update(id: string, dto: UpdateCampaignDTO): Promise<Campaign>
delete(id: string): Promise<void>
uploadImage(campaignId: string, file: File): Promise<string>
```

### order.service.ts
```typescript
getMyOrders(): Promise<Order[]>
getById(id: string): Promise<Order>
create(dto: CreateOrderDTO): Promise<Order>
cancel(id: string): Promise<void>
updateStatus(id: string, dto: UpdateOrderStatusDTO): Promise<Order>
getByCampaign(campaignId: string): Promise<Order[]>  // organizador/admin
```

---

## 8. Variables de entorno (.env)

```bash
VITE_INSFORGE_URL=https://tu-proyecto.insforge.com/api
VITE_INSFORGE_API_KEY=xxx
VITE_APP_NAME=GroupBuy China
VITE_APP_URL=https://groupbuychina.es
```

---

## 9. Capacitor — configuración (capacitor.config.ts)

```typescript
import { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'es.groupbuychina.app',
  appName: 'GroupBuy China',
  webDir: 'dist',
  plugins: {
    PushNotifications: {
      presentationOptions: ['badge', 'sound', 'alert']
    },
    SplashScreen: {
      launchShowDuration: 2000,
      backgroundColor: '#1a1a2e'
    }
  }
}
```

### Plugins a instalar
```bash
@capacitor/push-notifications   # alertas: campaña funded, envío, entrega
@capacitor/share                # compartir campaña por WhatsApp/Telegram
@capacitor/camera               # foto del producto recibido (confirmación)
@capacitor/browser              # abrir AliExpress / 1688 en webview
@capacitor/haptics              # feedback táctil al unirse a campaña
```

---

## 10. Flujos principales detallados

### Flujo A — Crear campaña (organizador)
```
1. Organizer busca producto en 1688/AliExpress
2. Copia URL del producto → pega en CreateCampaignForm
3. Rellena: título, descripción, precio/unidad, mínimo unidades, deadline
4. Indica si shipping/aduanas están incluidos en precio
5. Sube imágenes del producto
6. Publica campaña → status: 'open'
7. Comparte enlace de campaña (Capacitor Share)
```

### Flujo B — Unirse a campaña (buyer)
```
1. Buyer ve campaña en listado o recibe enlace
2. Ve CampaignDetail: precio, progreso, deadline countdown
3. Pulsa "Unirse" → JoinCampaignModal
4. Selecciona cantidad de unidades
5. Selecciona dirección de envío (o crea nueva)
6. Confirma → se crea Order (status: 'pending')
7. currentUnits de la campaña sube
8. Si currentUnits >= minUnits → campaña pasa a 'funded'
9. Push notification a todos los buyers + organizador: "¡Mínimo alcanzado!"
```

### Flujo C — Gestión post-funded (organizador)
```
1. Organizador recibe notificación: campaña funded
2. Contacta proveedor y realiza pedido
3. Actualiza campaña: status 'ordered', añade tracking si disponible
4. Cuando llega a España: status 'distributing'
5. Para cada order: actualiza status a 'shipped' con tracking individual
6. Cuando el buyer confirma recepción: order status 'delivered'
7. Cuando todos: campaña status 'delivered'
```

### Flujo D — Campaña sin mínimo (cancelación)
```
1. Llega deadline sin alcanzar minUnits
2. Cron job InsForge o manual: campaña → 'cancelled'
3. Todos los orders → 'cancelled'
4. Push notification a buyers: "Campaña cancelada por falta de participantes"
5. Si hubo pagos previos → proceso de refund
```

---

## 11. Convenciones de código (para Cursor)

- **Siempre** Composition API con `<script setup lang="ts">`
- **Nunca** Options API
- Props con `defineProps<{...}>()` tipado estricto
- Emits con `defineEmits<{...}>()`
- Composables en `shared/composables/` con prefijo `use`
- Stores en `features/[feature]/store/` con prefijo `use` y sufijo `Store`
- Servicios: funciones puras, sin estado, solo llamadas HTTP
- Nombres de archivos: PascalCase para componentes, camelCase para el resto
- CSS: solo Tailwind utility classes, sin CSS custom salvo variables de tema
- Todos los textos visibles en español (es-ES)
- Fechas: formato `dd/MM/yyyy` para display, ISO para API
- Precios: siempre en EUR con 2 decimales, símbolo `€` al final

---

## 12. Orden de implementación

```
Sprint 1 — Base
  [ ] Setup proyecto Vue 3 + Vite + TypeScript + Tailwind
  [ ] Configurar Capacitor
  [ ] Crear todos los tipos (src/types/)
  [ ] api.service.ts (base con auth headers)
  [ ] auth.service.ts + useAuthStore
  [ ] Login / Register views
  [ ] Router con guards de autenticación

Sprint 2 — Campañas (core)
  [ ] campaign.service.ts
  [ ] useCampaignStore
  [ ] CampaignsView (listado con filtros)
  [ ] CampaignCard con progress bar
  [ ] CampaignDetailView

Sprint 3 — Pedidos
  [ ] order.service.ts
  [ ] useOrderStore
  [ ] JoinCampaignModal
  [ ] MyOrdersView
  [ ] OrderTimeline

Sprint 4 — Organizador
  [ ] CreateCampaignView + CampaignForm
  [ ] MyCampaignsView
  [ ] Gestión estados campaña
  [ ] Upload imágenes

Sprint 5 — Mobile & Notificaciones
  [ ] Push notifications (Capacitor)
  [ ] Share campaña
  [ ] Optimización mobile UI
  [ ] Build iOS + Android

Sprint 6 — Admin & Pulido
  [ ] Panel admin
  [ ] Suppliers management
  [ ] Ratings y valoraciones
  [ ] Tests E2E críticos
```

---

## 13. Notas de negocio

- **Monetización futura:** comisión % sobre cada campaña funded, o suscripción organizadores pro
- **Confianza:** sistema de ratings organizadores es crítico para adopción
- **Legal:** el organizador actúa como particular que coordina una compra, no como importador comercial (hasta ciertos umbrales). Revisar con asesor cuando escale.
- **Aduanas España:** productos de China >150€ pagan IVA de importación + arancel. El precio/unidad debe reflejarlo o comunicarlo claramente.
- **Competencia directa:** Cosmobuyer, grupos de Telegram de compra conjunta. Diferencial: plataforma estructurada con seguimiento y reputación.
