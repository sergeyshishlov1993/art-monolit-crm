// Типы API бэкенда CRM_ART_Monolit_backend (Express + Sequelize).
// Источник — только код бэка: src/models, src/routes, src/services, src/index.js.
// DATE приходит в JSON строкой (ISO). Колонки без allowNull:false — `T | null`.

// ===== Общие ответы =====

// Большинство роутов и общий обработчик 404/500 отвечают { message }
export interface MessageResponse {
  message: string;
}

// /auth, /owner и middleware авторизации (401/403) отвечают { error }
export interface ErrorResponse {
  error: string;
}

// ===== Модели (src/models/*.js) =====

// Модель Warehouse
export interface Warehouse {
  id: string;
  name: string | null;
  length: string | null;
  width: string | null;
  thickness: string | null;
  priceM2: string | null;
  price: string | null;
  earnings: number | null;
  weight: string | null;
  quantity: number | null;
  defective: number | null;
  createdAt: string;
  updatedAt: string;
}

// Модель Arrival
export interface Arrival {
  id: string;
  materialId: string | null;
  name: string | null;
  length: string | null;
  width: string | null;
  thickness: string | null;
  priceM2: string | null;
  price: string | null;
  weight: string | null;
  quantity: number | null;
  defective: number | null;
  note: string | null; // откуда строка: камень из отменённого, архивного или изменённого заказа
  createdAt: string;
  updatedAt: string;
}

// Модель Defective
export interface Defective {
  id: string;
  name: string | null;
  length: string | null;
  width: string | null;
  thickness: string | null;
  priceM2: string | null;
  price: string | null;
  weight: string | null;
  quantity: number | null;
  createdAt: string;
  updatedAt: string;
  // колонка из belongsTo(Warehouse)
  warehouseId: string | null;
}

// Модель Materials
export interface Material {
  id: string;
  warehouseId: string | null;
  length: string | null;
  name: string | null;
  width: string | null;
  thickness: string | null;
  priceM2: string | null;
  price: string | null;
  weight: string | null;
  quantity: number | null;
  // в модели STRING, в отличие от Warehouse/Arrival
  defective: string | null;
  isCreateMenedger: boolean | null;
  createdAt: string;
  updatedAt: string;
  // колонка из belongsTo(Arrival)
  arrivalId: string | null;
}

// Модель Orders
export interface Order {
  id: string;
  first_name: string | null;
  second_name: string | null;
  phone: string | null;
  comment: string | null;
  name: string | null;
  address: string | null;
  prepayment: string | null;
  pay: string | null;
  totalPrice: string | null;
  sale: string | null;
  status: string | null;
  source: string | null;
  storeAddress: string | null;
  isPublic: boolean | null;
  preOrderId: string | null;
  variants?: number[] | null; // какие варианты просчёта вошли в заказ; null — все
  archivedAt: string | null;
  paidAt?: string | null; // «Оплачен полностью»: ставит сервер, когда оплаты покрыли сумму заказа
  statusChangedAt?: string | null;
  publicToken?: string | null; // ссылка клиенту /status/<token>
  siteUrl?: string | null; // памятник на сайте art-monolit.com.ua — кнопка на странице клиента
  clientOpenedAt?: string | null; // клиент впервые открыл ссылку
  readyDate?: string | null; // обещанная готовность, ГГГГ-ММ-ДД
  installDate?: string | null; // день установки, ГГГГ-ММ-ДД
  installTime?: string | null; // время установки, ЧЧ:ММ — обязательно вместе с днём
  burialCemetery?: string | null; // место захоронения: кладбище, участок, линия, место
  burialSection?: string | null;
  burialRow?: string | null;
  burialPlot?: string | null;
  order_number: string;
  createdAt: string;
  updatedAt: string;
}

// Модель OrderMaterials
export interface OrderMaterial {
  id: string;
  parentId: string;
  warehouseId: string | null;
  materialId: string | null;
  name: string | null;
  price: string | null;
  length: number | null;
  width: number | null;
  thickness: number | null;
  quantity: number | null;
  deficit: number;
  isCreatedMenedger: boolean | null;
  createdAt: string;
  updatedAt: string;
}

// Модель OrderWorks
export interface OrderWork {
  id: string;
  parentId: string;
  name: string | null;
  price: string | null;
  parentTitle: string | null;
  createdAt: string;
  updatedAt: string;
}

// Модель OrderServices
export interface OrderService {
  id: string;
  parentId: string;
  name: string | null;
  price: string | null;
  createdAt: string;
  updatedAt: string;
}

// Модель OrderDeads
export interface OrderDead {
  id: string;
  parentId: string;
  deadName: string;
  deadSecondName: string;
  deadSurName: string;
  deadDateDeath: string;
  deadDateBirth: string;
  epitaph?: string | null;
  createdAt: string;
  updatedAt: string;
}

// Ключи статусов (statusService.statusOptions = колонки OrderStatuses)
export type OrderStatusKey =
  | "new"
  | "layout"
  | "layout_accepted"
  | "engraving_front"
  | "engraving_reverse"
  | "engraving_plate"
  | "engraving_stand"
  | "milling"
  | "concreting"
  | "laying_tiles"
  | "installation"
  | "completed"
  | "cancelled";

// Модель OrderStatuses
export interface OrderStatus {
  id: string;
  parentId: string;
  new: boolean | null;
  layout: boolean | null;
  layout_accepted: boolean | null;
  engraving_front: boolean | null;
  engraving_reverse: boolean | null;
  engraving_plate: boolean | null;
  engraving_stand: boolean | null;
  milling: boolean | null;
  concreting: boolean | null;
  laying_tiles: boolean | null;
  installation: boolean | null;
  completed: boolean | null;
  cancelled: boolean | null;
  createdAt: string;
  updatedAt: string;
}

// Модель OrderPhotoLinks
export interface OrderPhotoLink {
  id: string;
  parentId: string;
  fileKey: string;
  url: string;
  description: string | null;
  type: string | null;
  createdAt: string;
  updatedAt: string;
}

// Модель PreOrders
export interface PreOrder {
  id: string;
  number?: number; // постоянный номер, ставит сервер
  first_name: string | null;
  second_name: string | null;
  phone: string | null;
  comment: string | null;
  name: string | null;
  address: string | null;
  storeAddress: string | null;
  totalPrice: string | null;
  source: string | null;
  isDraft: boolean | null;
  isPublic: boolean | null;
  rejectedAt?: string | null; // «Отказ»: клиент не купил
  rejectReason?: string | null;
  rejectComment?: string | null;
  callbackAt?: string | null; // «Перезвонить»: когда напомнить автору (колокольчик)
  variants?: number[] | null; // номера вариантов по порядку; null — один
  variantNames?: Record<string, string> | null; // названия вариантов по номеру
  createdAt: string;
  updatedAt: string;
}

// Модель PreOrderMaterials
export interface PreOrderMaterial {
  id: string;
  parentId: string;
  variant: number; // номер варианта просчёта
  warehouseId: string | null;
  name: string | null;
  price: string | null;
  quantity: number | null;
  isCreatedMenedger: boolean | null;
  createdAt: string;
  updatedAt: string;
}

// Модель PreOrderServices
export interface PreOrderService {
  id: string;
  parentId: string;
  variant: number; // номер варианта просчёта
  name: string | null;
  price: string | null;
  createdAt: string;
  updatedAt: string;
}

// Модель PreOrderWorks
export interface PreOrderWork {
  id: string;
  parentId: string;
  variant: number; // номер варианта просчёта
  name: string | null;
  price: string | null;
  parentTitle: string | null;
  createdAt: string;
  updatedAt: string;
}

// Модель User (password в ответы не попадает — см. PublicUser)
export interface User {
  id: string;
  name: string;
  password: string;
  address: string | null;
  isOwner: boolean | null;
  createdAt: string;
  updatedAt: string;
}

// Пользователь в ответах: defaultScope исключает password
export type PublicUser = Omit<User, "password">;

// Модель RefreshToken
export interface RefreshToken {
  id: string;
  token: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

// Модель Permission
export interface Permission {
  id: string;
  name: string | null;
  key: string | null;
  createdAt: string;
  updatedAt: string;
}

// Модель Role
export interface Role {
  id: string;
  name: string | null;
  createdAt: string;
  updatedAt: string;
}

// Модель UserRole
export interface UserRole {
  id: string;
  userId: string;
  roleId: string;
  createdAt: string;
  updatedAt: string;
}

// Модель RolePermission
export interface RolePermission {
  id: string;
  roleId: string;
  permissionId: string;
  createdAt: string;
  updatedAt: string;
}

// Модель Stores
export interface Store {
  id: string;
  name: string | null;
  phone?: string | null; // для страницы клиента; пусто — общий номер из «Настроек»
  createdAt: string;
  updatedAt: string;
}

// ===== Модели со связями (include в роутах/сервисах) =====

// Orders + include [OrderMaterials, OrderWorks, OrderServices, OrderStatuses, OrderDeads, OrderPhotoLinks]
export interface OrderWithRelations extends Order {
  OrderMaterials: OrderMaterial[];
  OrderWorks: OrderWork[];
  OrderServices: OrderService[];
  OrderStatuses: OrderStatus[];
  OrderDeads: OrderDead[];
  OrderPhotoLinks: OrderPhotoLink[];
  OrderPayments?: OrderPayment[];
}

// Оплата заказа (OrderPayments). Сумма оплат — Order.prepayment («оплачено»).
export type PaymentMethod = "cash" | "card" | "invoice";
export interface OrderPayment {
  id: string;
  orderId: string;
  amount: string;
  method: PaymentMethod | null;
  paidAt: string;
}
// Ответ POST/DELETE /orders/:id/payments
export interface PaymentState {
  prepayment: string | null;
  pay: string | null;
  paidAt: string | null;
  OrderPayments: OrderPayment[];
}

// PreOrders + include [PreOrderMaterials, PreOrderWorks, PreOrderServices]
export interface PreOrderWithRelations extends PreOrder {
  PreOrderMaterials: PreOrderMaterial[];
  PreOrderWorks: PreOrderWork[];
  PreOrderServices: PreOrderService[];
  siteLeadAttribution?: {
    city?: string | null;
    utmSource?: string | null;
    utmMedium?: string | null;
    utmCampaign?: string | null;
    utmContent?: string | null;
    entryPath?: string | null;
    product?: { id: string; name: string; imageUrl: string } | null;
  } | null;
}

// ===== Auth (/auth) =====

// POST /auth/login
export interface LoginRequest {
  name: string;
  password: string;
}

// POST /auth/login (ошибки 401/429 — ErrorResponse)
export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  // ключи Permission.key всех ролей пользователя
  permissions: string[];
  user: PublicUser;
}

// POST /auth/logout
export interface LogoutRequest {
  refreshToken: string | null;
}

// POST /auth/logout
export type LogoutResponse = MessageResponse;

// POST /auth/refresh
export interface RefreshRequest {
  refreshToken: string | null;
}

// POST /auth/refresh (ошибка 401 — ErrorResponse)
export interface RefreshResponse {
  accessToken: string;
}

// ===== Склад (/warehouse) =====

// GET /warehouse
export interface WarehouseListQuery {
  // слова через пробел, каждое ищется в name/length/width/thickness
  search?: string;
}

// GET /warehouse
export interface WarehouseListResponse {
  message: string;
  warehouse: Warehouse[];
}

// POST /warehouse/create (бэк передаёт item в Warehouse.create без проверки полей)
export interface WarehouseCreateRequest {
  item: Partial<Warehouse>;
}

// POST /warehouse/create
export interface WarehouseCreateResponse {
  message: string;
  item: Warehouse;
}

// PUT /warehouse/update/:id (defective отдельно, через setDefective)
export interface WarehouseUpdateRequest {
  item: Partial<Warehouse>;
}

// PUT /warehouse/update/:id
export interface WarehouseUpdateResponse {
  message: string;
  item: Warehouse;
}

// DELETE /warehouse/delete/:id
export type WarehouseDeleteResponse = MessageResponse;

// ===== Приход (/arrival) =====

// GET /arrival
export interface ArrivalListQuery {
  search?: string;
}

// GET /arrival
export interface ArrivalListResponse {
  message: string;
  arrival: Arrival[];
}

// POST /arrival/create (materialId бэк ставит сам)
export interface ArrivalCreateRequest {
  arrivalData: Partial<Arrival>;
}

// POST /arrival/create (ключ именно materials, внутри — запись Arrival)
export interface ArrivalCreateResponse {
  message: string;
  materials: Arrival;
}

// PUT /arrival/update/:id
export interface ArrivalUpdateRequest {
  arrivalData: Partial<Arrival>;
}

// PUT /arrival/update/:id
export interface ArrivalUpdateResponse {
  message: string;
  arrival: Arrival;
}

// DELETE /arrival/delete/:id
export type ArrivalDeleteResponse = MessageResponse;

// DELETE /arrival/clear
export type ArrivalClearResponse = MessageResponse;

// POST /arrival/transfer-to-warehouse (тела нет; 404 — MessageResponse)
export type ArrivalTransferResponse = MessageResponse;

// ===== Заказ материалов (/materials) =====

// GET /materials
export interface MaterialsListQuery {
  search?: string;
}

// GET /materials
export interface MaterialsListResponse {
  message: string;
  materials: Material[];
}

// POST /materials/create
export interface MaterialCreateRequest {
  materialsData: Partial<Material>;
}

// POST /materials/create
export interface MaterialCreateResponse {
  message: string;
  materials: Material;
}

// PUT /materials/update/:id
export interface MaterialUpdateRequest {
  materialsData: Partial<Material>;
}

// PUT /materials/update/:id (ключ material, в единственном числе)
export interface MaterialUpdateResponse {
  message: string;
  material: Material;
}

// DELETE /materials/delete/:id
export type MaterialDeleteResponse = MessageResponse;

// DELETE /materials/clear
export type MaterialsClearResponse = MessageResponse;

// POST /materials/transfer-to-arrival (тела нет; 404 — MessageResponse)
export type MaterialsTransferResponse = MessageResponse;

// ===== Брак (/defective) =====

// GET /defective
export interface DefectiveListQuery {
  search?: string;
}

// GET /defective
export interface DefectiveListResponse {
  message: string;
  defective: Defective[];
}

// PUT /defective/update-quantity/:id (бэк делает Number(quantity) || 0)
export interface DefectiveUpdateQuantityRequest {
  quantity: number | string;
}

// PUT /defective/update-quantity/:id (возвращает запись склада, не брака)
export interface DefectiveUpdateQuantityResponse {
  message: string;
  warehouseItem: Warehouse;
}

// DELETE /defective/delete/:id
export type DefectiveDeleteResponse = MessageResponse;

// ===== Заказы (/orders) =====

// Строка материала заказа: spread в OrderMaterials.create + поля для Materials (кастомный/дефицит)
export interface OrderMaterialInput
  extends Partial<Omit<OrderMaterial, "length" | "width" | "thickness" | "quantity">> {
  // '' бэк превращает в null
  length?: number | "" | null;
  width?: number | "" | null;
  thickness?: number | "" | null;
  // parseFloat; строка без name или с quantity <= 0 пропускается
  quantity?: number | string | null;
  // пишутся только в Materials при isCreatedMenedger
  priceM2?: string | null;
  weight?: string | null;
}

// Фото из rowsPhotos: бэк читает id, url, key, description, type
export interface OrderPhotoInput {
  // при обновлении: фото с id из старых остаются, остальные удаляются
  id?: string;
  url: string;
  // пишется в OrderPhotoLinks.fileKey; без key фото при обновлении пропускается
  key: string;
  description?: string | null;
  type?: string | null;
}

// rowsPhotos: бэк склеивает carvings, artistic, mockups (макеты дизайнера: картинки и PSD) и installed (фото с установки)
export interface OrderRowsPhotos {
  carvings?: OrderPhotoInput[];
  artistic?: OrderPhotoInput[];
  mockups?: OrderPhotoInput[];
  installed?: OrderPhotoInput[];
}

// POST /orders/create (id, createdAt, updatedAt из orderData отбрасываются; order_number, status и суммы ставит бэк)
export interface OrderCreateRequest {
  orderData: Partial<Order>;
  orderDeads: Partial<OrderDead>[];
  // обязателен: бэк вызывает orderMaterials.map
  orderMaterials: OrderMaterialInput[];
  orderWorks: Partial<OrderWork>[];
  orderServices: Partial<OrderService>[];
  rowsPhotos: OrderRowsPhotos;
  // перевод просчёта: в той же транзакции просчёт отмечается переведённым; повтор вернёт тот же заказ
  preOrderId?: string;
}

// POST /orders/create (order — созданная запись без связей)
export interface OrderCreateResponse {
  message: string;
  order: Order;
}

// PUT /orders/update/:id (id, order_number, createdAt, updatedAt из orderData отбрасываются)
export interface OrderUpdateRequest {
  orderData: Partial<Order>;
  orderDeads: Partial<OrderDead>[];
  // обязателен: бэк вызывает orderMaterials.map
  orderMaterials: OrderMaterialInput[];
  orderWorks: Partial<OrderWork>[];
  orderServices: Partial<OrderService>[];
  // нет rowsPhotos — фото не трогаются
  rowsPhotos?: OrderRowsPhotos;
}

// PUT /orders/update/:id (ошибка 400 — MessageResponse)
export interface OrderUpdateResponse {
  message: string;
  order: Order;
}

// GET /orders
export interface OrdersListQuery {
  // "all" — без фильтра
  status?: OrderStatusKey | "all";
  // YYYY-MM-DD по Киеву; фильтр только если заданы обе даты
  startDate?: string;
  endDate?: string;
  // по order_number, phone, first_name, second_name
  search?: string;
  // "Все магазины" — без фильтра
  storeAddress?: string;
  // "all" — без фильтра
  source?: string;
  page?: number;
  per_page?: number;
  archived?: boolean;
}

// GET /orders (без message)
export interface OrdersListResponse {
  orders: OrderWithRelations[];
  totalOrders: number;
  currentPage: number;
  perPage: number;
  totalPages: number;
}

// GET /orders/calc-orders
export type OrdersCalcQuery = Omit<OrdersListQuery, "page" | "per_page">;

// GET /orders/calc-orders (totalSum — SUM по строковой колонке totalPrice)
export interface OrdersCalcResponse {
  totalOrders: number;
  totalSum: number;
}

// GET /orders/:id (404 — MessageResponse)
export interface OrderResponse {
  message: string;
  order: OrderWithRelations;
}

// PUT /orders/change-status-order (главный статус — последний в statuses)
export interface OrderChangeStatusRequest {
  orderId: string;
  statuses: OrderStatusKey[];
  // только для текста уведомления в Telegram
  name: string;
}

// PUT /orders/change-status-order (newStatus — русская подпись, например "Новый")
export interface OrderChangeStatusResponse {
  message: string;
  newStatus: string;
}

// DELETE /orders/delete-from-s3
export interface OrderDeleteFromS3Query {
  // только uploads/<имя>, ещё не привязанный к заказу
  fileKey: string;
}

// DELETE /orders/delete-from-s3 (400 — MessageResponse)
export type OrderDeleteFromS3Response = MessageResponse;

// DELETE /orders/remove-order/:orderId (нет заказа — 500)
export interface OrderRemoveResponse {
  success: true;
  message: string;
}

// ===== Загрузка фото (S3) =====

// POST /api/s3-presigned-url
export interface S3PresignedUrlRequest {
  fileName: string;
}

// POST /api/s3-presigned-url (400 — ErrorResponse)
export interface S3PresignedUrlResponse {
  presignedUrl: string;
  fileUrl: string;
  fileKey: string;
}

// ===== Просчёты (/pre-orders) =====

// GET /pre-orders
export interface PreOrdersListQuery {
  // ставит where[status] = true
  status?: "isDraft" | "isPublic";
  // YYYY-MM-DD по Киеву; только обе сразу, иначе 400
  startDate?: string;
  endDate?: string;
  // по phone, first_name, second_name
  search?: string;
  // LIKE %storeAddress%
  storeAddress?: string;
  page?: number;
  per_page?: number;
}

// GET /pre-orders
export interface PreOrdersListResponse {
  message: string;
  orders: PreOrderWithRelations[];
  totalOrders: number;
  currentPage: number;
  perPage: number;
  totalPages: number;
}

// GET /pre-orders/:id (404 — MessageResponse)
export interface PreOrderResponse {
  message: string;
  order: PreOrderWithRelations;
}

// Позиция просчёта: spread в create, quantity ?? 1 (у услуг/работ колонки quantity нет)
export type PreOrderItemInput<T> = Partial<T> & { quantity?: number | null };

// POST /pre-orders/create-preorder
export interface PreOrderCreateRequest {
  preOrderData: Partial<PreOrder>;
  preOrderMaterials: PreOrderItemInput<PreOrderMaterial>[];
  preOrderServices: PreOrderItemInput<PreOrderService>[];
  preOrderWorks: PreOrderItemInput<PreOrderWork>[];
}

// POST /pre-orders/create-preorder (preOrder без связей)
export interface PreOrderCreateResponse {
  message: string;
  preOrder: PreOrder;
}

// PUT /pre-orders/update-preorder/:id (позиции пересоздаются целиком)
export interface PreOrderUpdateRequest {
  preOrderData: Partial<PreOrder>;
  preOrderMaterials: PreOrderItemInput<PreOrderMaterial>[];
  preOrderServices: PreOrderItemInput<PreOrderService>[];
  preOrderWorks: PreOrderItemInput<PreOrderWork>[];
}

// PUT /pre-orders/update-preorder/:id
export interface PreOrderUpdateResponse {
  message: string;
  preOrder: PreOrder;
}

// DELETE /pre-orders/remove-order/:orderId
export type PreOrderRemoveResponse = MessageResponse;

// ===== Владелец (/owner) =====

// Право в ответах /owner/users и /owner/roles
export interface OwnerPermission {
  id: string;
  name: string | null;
  key: string | null;
}

// Роль внутри пользователя в GET /owner/users
export interface OwnerUserRole {
  id: string;
  name: string | null;
  permissions: OwnerPermission[];
}

// Пользователь в GET /owner/users
export interface OwnerUser {
  id: string;
  name: string;
  address: string | null;
  createdAt: string;
  roles: OwnerUserRole[];
}

// GET /owner/users (массив без обёртки)
export type OwnerUsersResponse = OwnerUser[];

// POST /owner/create-user (roleId пустой — без роли; 404 — ErrorResponse)
export interface OwnerCreateUserRequest {
  name: string;
  password: string;
  roleId: string | null;
  address: string | null;
}

// POST /owner/create-user
export interface OwnerCreateUserResponse {
  message: string;
  user: PublicUser;
}

// PUT /owner/update-user/:id (пустые name/address/password/roleId не меняются)
export interface OwnerUpdateUserRequest {
  name?: string;
  password?: string;
  roleId?: string | null;
  address?: string | null;
}

// PUT /owner/update-user/:id (404 — ErrorResponse)
export interface OwnerUpdateUserResponse {
  message: string;
  user: PublicUser;
}

// DELETE /owner/delete-user/:id (404 — ErrorResponse)
export type OwnerDeleteUserResponse = MessageResponse;

// Роль в GET /owner/roles
export interface OwnerRole {
  id: string;
  name: string | null;
  createdAt: string;
  permissions: OwnerPermission[];
}

// GET /owner/roles (массив без обёртки)
export type OwnerRolesResponse = OwnerRole[];

// POST /owner/create-role-with-permissions (permissionIds — это Permission.key, не id)
export interface OwnerCreateRoleRequest {
  name: string;
  // нет/пусто — роль без прав
  permissionIds?: string[];
}

// POST /owner/create-role-with-permissions (404 — ErrorResponse)
export interface OwnerCreateRoleResponse {
  message: string;
  role: Role;
}

// PUT /owner/update-role-permissions (permissionIds — Permission.key; заменяет все права роли)
export interface OwnerUpdateRolePermissionsRequest {
  roleId: string;
  permissionIds: string[];
}

// PUT /owner/update-role-permissions (404 — ErrorResponse)
export interface OwnerUpdateRolePermissionsResponse {
  message: string;
  role: Role;
}

// DELETE /owner/delete-role/:id (404 — ErrorResponse)
export type OwnerDeleteRoleResponse = MessageResponse;

// GET /owner/stores
export interface OwnerStoresResponse {
  stores: Store[];
}

// POST /owner/create-store
export interface OwnerCreateStoreRequest {
  name: string;
  phone?: string;
}

// POST /owner/create-store (ключ stores, внутри одна запись)
export interface OwnerCreateStoreResponse {
  message: string;
  stores: Store;
}

// PUT /owner/update-store/:id (пустой name не меняется)
export interface OwnerUpdateStoreRequest {
  name: string;
  phone?: string | null;
}

// PUT /owner/update-store/:id (404 — ErrorResponse)
export interface OwnerUpdateStoreResponse {
  message: string;
  store: Store;
}

// DELETE /owner/delete-store/:id (404 — ErrorResponse)
export type OwnerDeleteStoreResponse = MessageResponse;
