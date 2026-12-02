import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, OpenAPIObject, SwaggerModule } from '@nestjs/swagger';
import {
  OperationObject,
  ParameterObject,
  RequestBodyObject,
  ResponseObject,
  SchemaObject,
} from '@nestjs/swagger/dist/interfaces/open-api-spec.interface';
import {
  MAX_NAME_LENGTH,
  MAX_NOTE_LENGTH,
  MAX_QUANTITY,
  MAX_VND,
  MIN_NAME_LENGTH,
  MIN_PASSWORD_LENGTH,
  MIN_QUANTITY,
} from '../domain/constants';
import {
  MAX_LINE_TOPPINGS,
  MAX_ORDER_LINES,
} from '../orders/dto/create-order.dto';

// Documentation only: runtime continues to use the existing strict parsers.
const uuid: SchemaObject = {
  type: 'string',
  format: 'uuid',
  example: '6b3d8d25-b9a4-4c1f-909c-d9c9162ec640',
};
const str = (example?: string): SchemaObject => ({
  type: 'string',
  ...(example === undefined ? {} : { example }),
});
const choices = (...values: string[]): SchemaObject => ({
  type: 'string',
  enum: values,
  example: values[0],
});
const money: SchemaObject = {
  type: 'integer',
  format: 'int32',
  minimum: 0,
  maximum: MAX_VND,
  example: 29000,
  description: 'Đơn vị VND, số nguyên.',
};
const date: SchemaObject = {
  type: 'string',
  format: 'date-time',
  example: '2026-11-30T00:00:00.000Z',
};
const size = choices('S', 'M', 'L');
const status = choices(
  'PENDING',
  'PAID',
  'PREPARING',
  'READY',
  'COMPLETED',
  'CANCELLED',
);
const method = choices('WALLET', 'CARD');
const role = choices('CUSTOMER', 'STAFF', 'MANAGER');
const obj = (
  properties: Record<string, SchemaObject>,
  required = Object.keys(properties),
): SchemaObject => ({
  type: 'object',
  properties,
  required,
  additionalProperties: false,
});
const array = (items: SchemaObject): SchemaObject => ({ type: 'array', items });
const nullable = (schema: SchemaObject): SchemaObject => ({
  ...schema,
  nullable: true,
});
const quantity: SchemaObject = {
  type: 'integer',
  minimum: MIN_QUANTITY,
  maximum: MAX_QUANTITY,
  example: 1,
};
const note: SchemaObject = { type: 'string', maxLength: MAX_NOTE_LENGTH };
const email: SchemaObject = {
  type: 'string',
  format: 'email',
  maxLength: 254,
  example: 'customer@example.com',
  description: 'Chuẩn hóa trim và chữ thường trước khi lưu/tra cứu.',
};
const password: SchemaObject = {
  type: 'string',
  format: 'password',
  writeOnly: true,
  example: 'ExampleOnly123!',
  description: 'Không trim; tối đa 72 byte UTF-8 khi xác thực.',
};
const register = obj({
  name: {
    ...str('Khách hàng mẫu'),
    minLength: MIN_NAME_LENGTH,
    maxLength: MAX_NAME_LENGTH,
    description: 'Độ dài sau khi trim.',
  },
  email,
  password: {
    ...password,
    minLength: MIN_PASSWORD_LENGTH,
    description: 'Ít nhất 8 ký tự, có chữ và số; tối đa 72 byte UTF-8.',
  },
});
const login = obj({ email: str('customer@example.com'), password });
const user = obj({ id: uuid, email, name: str(), role });
const registeredUser = obj({
  id: uuid,
  email,
  name: str(),
  role: choices('CUSTOMER'),
});
const loginResult = obj({
  accessToken: { ...str(), description: 'JWT Bearer; không chia sẻ token.' },
  user,
});
const productProperties = {
  id: uuid,
  name: str('Cà phê sữa đá'),
  description: str(),
  basePrice: money,
  imageUrl: nullable(str('/images/menu/ca-phe-sua-da.svg')),
  category: str('coffee'),
  available: { type: 'boolean', example: true } as SchemaObject,
};
const product = obj(productProperties);
const productDetail = obj({
  ...productProperties,
  sizes: array(obj({ code: size, extraPrice: money })),
  toppings: array(obj({ id: uuid, name: str('Trân châu'), price: money })),
});
const line = obj(
  {
    productId: uuid,
    size,
    quantity,
    toppingIds: {
      ...array(uuid),
      maxItems: MAX_LINE_TOPPINGS,
      uniqueItems: true,
    },
    note,
  },
  ['productId', 'size', 'quantity'],
);
const createOrder = obj({
  items: { ...array(line), minItems: 1, maxItems: MAX_ORDER_LINES },
});
const orderItem = obj({
  id: uuid,
  productId: uuid,
  productName: str('Cà phê sữa đá'),
  size,
  quantity,
  note: nullable(note),
  unitPrice: money,
  lineTotal: money,
  toppings: array(
    obj({ toppingId: nullable(uuid), toppingName: str(), price: money }),
  ),
});
const orderProperties = {
  id: uuid,
  status,
  subtotal: money,
  discountAmount: { ...money, example: 0 },
  totalAmount: money,
  createdAt: date,
  expiresAt: date,
  items: array(orderItem),
};
const order = obj(orderProperties);
const orderDetail = obj({
  ...orderProperties,
  payments: array(
    obj({
      id: uuid,
      method,
      status: choices('SUCCESS', 'FAILED'),
      amount: money,
      failureReason: nullable(str()),
      createdAt: date,
    }),
  ),
});
const paymentRequest = obj(
  {
    orderId: uuid,
    method,
    simulate: {
      ...choices('SUCCESS', 'FAILED'),
      description: 'Chỉ có tác dụng khi PAYMENT_ALLOW_SIMULATE=true.',
    },
  },
  ['orderId', 'method'],
);
const paymentResult = obj({
  paymentId: uuid,
  orderId: uuid,
  status: choices('SUCCESS'),
  orderStatus: choices('PAID'),
});
const staffRequest = obj({
  status: choices('PREPARING', 'READY', 'COMPLETED'),
});

function json(description: string, schema: SchemaObject): ResponseObject {
  return { description, content: { 'application/json': { schema } } };
}

function err(
  code: number,
  title: string,
  message: string,
  domainCode?: string,
): ResponseObject {
  const schema = obj(
    {
      statusCode: { type: 'integer', enum: [code], example: code },
      error: str(title),
      message: str(message),
      ...(domainCode ? { code: str(domainCode) } : {}),
    },
    domainCode && code !== 400
      ? ['statusCode', 'error', 'message', 'code']
      : ['statusCode', 'error', 'message'],
  );
  return json(domainCode ? `${message} (${domainCode})` : message, schema);
}

const rateLimited: ResponseObject = {
  ...err(
    429,
    'Too Many Requests',
    'Quá nhiều yêu cầu. Vui lòng thử lại sau.',
    'RATE_LIMITED',
  ),
  headers: {
    'Retry-After': {
      description: 'Số giây cần chờ',
      schema: { type: 'integer', minimum: 1 },
    },
  },
};

const bad = err(
  400,
  'Bad Request',
  'Dữ liệu không hợp lệ.',
  'VALIDATION_ERROR',
);
const unauthorized = err(
  401,
  'Unauthorized',
  'Token thiếu hoặc không hợp lệ.',
  'UNAUTHORIZED',
);
const forbidden = err(
  403,
  'Forbidden',
  'Không có quyền thực hiện thao tác.',
  'FORBIDDEN',
);
const missingOrder = err(404, 'Not Found', 'Không tìm thấy đơn hàng.');
const missingProduct = err(
  404,
  'Not Found',
  'Không tìm thấy sản phẩm.',
  'PRODUCT_NOT_FOUND',
);
const outOfStock = err(
  409,
  'Conflict',
  'Sản phẩm không đủ tồn kho hoặc không còn bán.',
  'OUT_OF_STOCK',
);
const internal = err(500, 'Internal Server Error', 'Lỗi hệ thống nội bộ');
const protectedErrors = { '401': unauthorized, '403': forbidden };
const idParam: ParameterObject = {
  name: 'id',
  in: 'path',
  required: true,
  schema: uuid,
};
const keyParam: ParameterObject = {
  name: 'Idempotency-Key',
  in: 'header',
  required: true,
  description: 'Khóa riêng theo user; dùng lại khi retry cùng nội dung.',
  schema: {
    type: 'string',
    minLength: 1,
    maxLength: 128,
    pattern: '^[A-Za-z0-9._:-]{1,128}$',
    example: 'payment-attempt-001',
  },
};
const body = (schema: SchemaObject): RequestBodyObject => ({
  required: true,
  content: { 'application/json': { schema } },
});

type Verb = 'get' | 'post' | 'patch';
type Route = {
  path: string;
  verb: Verb;
  tag: string;
  summary: string;
  description: string;
  auth?: boolean;
  parameters?: ParameterObject[];
  request?: SchemaObject;
  responses: Record<string, ResponseObject>;
};

const routes: Route[] = [
  {
    path: '/health',
    verb: 'get',
    tag: 'Health',
    summary: 'Kiểm tra API và PostgreSQL',
    description:
      'Public; không cache. HTTP 503 có cấu trúc riêng, không lộ lỗi DB.',
    responses: {
      '200': json(
        'Khả dụng',
        obj({ status: choices('ok'), db: choices('up') }),
      ),
      '503': json(
        'DB không khả dụng',
        obj({ status: choices('error'), db: choices('down') }),
      ),
    },
  },
  {
    path: '/products',
    verb: 'get',
    tag: 'Products',
    summary: 'Danh sách đồ uống (FR-01)',
    description:
      'Public; gồm cả sản phẩm không khả dụng. available=false khi hết hàng hoặc ngừng bán.',
    responses: { '200': json('Danh sách menu', array(product)) },
  },
  {
    path: '/products/{id}',
    verb: 'get',
    tag: 'Products',
    summary: 'Chi tiết đồ uống (FR-03)',
    description:
      'Public; size và topping khả dụng. Dùng ID đúng như API menu trả về.',
    parameters: [idParam],
    responses: {
      '200': json('Chi tiết', productDetail),
      '400': bad,
      '404': missingProduct,
    },
  },
  {
    path: '/auth/register',
    verb: 'post',
    tag: 'Auth',
    summary: 'Đăng ký khách hàng (FR-05)',
    description:
      'Public; chỉ tạo CUSTOMER, không nhận role và trường lạ. Email chuẩn hóa.',
    request: register,
    responses: {
      '201': json('Tài khoản mới, không trả JWT', registeredUser),
      '400': bad,
      '409': err(409, 'Conflict', 'Email đã được sử dụng.', 'EMAIL_TAKEN'),
      '429': rateLimited,
    },
  },
  {
    path: '/auth/login',
    verb: 'post',
    tag: 'Auth',
    summary: 'Đăng nhập (FR-05)',
    description:
      'Public; CUSTOMER, STAFF hoặc MANAGER. Sai thông tin xác thực trả 401 chung.',
    request: login,
    responses: {
      '200': json('JWT và thông tin công khai', loginResult),
      '400': bad,
      '401': err(
        401,
        'Unauthorized',
        'Email hoặc mật khẩu không đúng.',
        'INVALID_CREDENTIALS',
      ),
      '429': rateLimited,
    },
  },
  {
    path: '/orders',
    verb: 'post',
    tag: 'Orders',
    auth: true,
    summary: 'Tạo đơn hàng (FR-06)',
    description:
      'CUSTOMER. Server tính giá, gộp tồn kho, khóa dòng sản phẩm và tạo PENDING trong một transaction. expiresAt sau 30 phút; tự hủy chưa triển khai.',
    request: createOrder,
    responses: {
      '201': json(
        'Đơn PENDING',
        obj({ ...orderProperties, status: choices('PENDING') }),
      ),
      '400': bad,
      ...protectedErrors,
      '404': missingProduct,
      '409': outOfStock,
    },
  },
  {
    path: '/orders',
    verb: 'get',
    tag: 'Orders',
    auth: true,
    summary: 'Lịch sử đơn của tôi (FR-08)',
    description: 'CUSTOMER; chỉ đơn của JWT hiện tại, mới nhất trước.',
    responses: { '200': json('Lịch sử', array(order)), ...protectedErrors },
  },
  {
    path: '/orders/{id}',
    verb: 'get',
    tag: 'Orders',
    auth: true,
    summary: 'Chi tiết và trạng thái đơn (FR-08/09)',
    description:
      'CUSTOMER; đơn không tồn tại hoặc của người khác đều trả 404 chung, chưa có mã ORDER_NOT_FOUND.',
    parameters: [idParam],
    responses: {
      '200': json('Chi tiết và thanh toán', orderDetail),
      '400': bad,
      ...protectedErrors,
      '404': missingOrder,
    },
  },
  {
    path: '/payments',
    verb: 'post',
    tag: 'Payments',
    auth: true,
    summary: 'Thanh toán mô phỏng (FR-07)',
    description:
      'CUSTOMER; không thu tiền thật. Cùng user/key/nội dung trả lại response cũ (kể cả 402). Khi bật simulate, bỏ trường và gửi SUCCESS là hai hash khác nhau; khi tắt, trường bị bỏ qua kể cả giá trị không hợp lệ. Khuyến nghị bỏ simulate khi dùng bình thường.',
    parameters: [keyParam],
    request: paymentRequest,
    responses: {
      '200': json('Thanh toán thành công hoặc replay', paymentResult),
      '400': bad,
      ...protectedErrors,
      '402': err(
        402,
        'Payment Required',
        'Thanh toán mô phỏng thất bại.',
        'PAYMENT_DECLINED',
      ),
      '404': missingOrder,
      '409': err(
        409,
        'Conflict',
        'Đơn hàng không thể thanh toán.',
        'ORDER_NOT_PAYABLE',
      ),
      '422': err(
        422,
        'Unprocessable Entity',
        'Khóa idempotency đã được dùng với nội dung khác.',
        'IDEMPOTENCY_KEY_REUSED',
      ),
    },
  },
  {
    path: '/staff/orders',
    verb: 'get',
    tag: 'Staff Orders',
    auth: true,
    summary: 'Hàng đợi xử lý đơn (FR-09)',
    description: 'STAFF hoặc MANAGER; PAID/PREPARING/READY, cũ nhất trước.',
    responses: {
      '200': json(
        'Hàng đợi',
        array(
          obj({
            ...orderProperties,
            status: choices('PAID', 'PREPARING', 'READY'),
          }),
        ),
      ),
      ...protectedErrors,
    },
  },
  {
    path: '/staff/orders/{id}/status',
    verb: 'patch',
    tag: 'Staff Orders',
    auth: true,
    summary: 'Cập nhật trạng thái đơn (FR-09)',
    description:
      'STAFF hoặc MANAGER; chỉ PAID → PREPARING → READY → COMPLETED. Trạng thái chuỗi không hợp lệ, nhảy bước, hủy hoặc tranh chấp cập nhật trả 409; sai kiểu/trường trả 400.',
    parameters: [idParam],
    request: staffRequest,
    responses: {
      '200': json(
        'Đơn đã cập nhật',
        obj({
          ...orderProperties,
          status: choices('PREPARING', 'READY', 'COMPLETED'),
        }),
      ),
      '400': bad,
      ...protectedErrors,
      '404': missingOrder,
      '409': err(
        409,
        'Conflict',
        'Chuyển trạng thái không hợp lệ.',
        'INVALID_STATUS_TRANSITION',
      ),
    },
  },
];

// Enrich Nest-generated operations; fail fast in documentation mode if a route
// has been renamed/added without updating the contract. No HTTP handlers change.
export function buildBrewLiteOpenApi(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('BrewLite API')
    .setDescription('API đặt đồ uống — sandbox V2.4, thanh toán mô phỏng.')
    .setVersion('1.1')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  const verbs = [
    'get',
    'post',
    'patch',
    'put',
    'delete',
    'options',
    'head',
    'trace',
  ];
  const discovered = Object.entries(document.paths).flatMap(([path, item]) =>
    verbs.filter((verb) => verb in item).map((verb) => `${verb} ${path}`),
  );
  const expected = routes.map(({ path, verb }) => `${verb} ${path}`);
  if (
    discovered.length !== expected.length ||
    expected.some((route) => !discovered.includes(route))
  ) {
    throw new Error(
      'BrewLite OpenAPI route inventory does not match controllers.',
    );
  }
  document.tags = [...new Set(routes.map((route) => route.tag))].map(
    (name) => ({ name }),
  );
  for (const route of routes) {
    const operation = document.paths[route.path][route.verb] as OperationObject;
    operation.tags = [route.tag];
    operation.summary = route.summary;
    operation.description = route.description;
    operation.security = route.auth ? [{ bearer: [] }] : [];
    operation.parameters = route.parameters ?? [];
    if (route.request) operation.requestBody = body(route.request);
    else delete operation.requestBody;
    operation.responses = { ...route.responses, '500': internal };
  }
  // Operations above use complete inline schemas, not generated DTO references.
  if (document.components) document.components.schemas = {};
  return document;
}
