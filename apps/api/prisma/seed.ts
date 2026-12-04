import { PrismaClient, Role, Size } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { validateSeedCredentials } from '../src/auth/seed-credentials';

const prisma = new PrismaClient();

const TOPPINGS = [
  {
    id: '0d680c3d-e957-4c5b-b789-24fb43edbd5e',
    name: 'Trân châu đen',
    price: 5000,
    available: true,
  },
  {
    id: 'c131ee9e-bead-436d-9637-62fb7c5c2d67',
    name: 'Thạch cà phê',
    price: 6000,
    available: true,
  },
  {
    id: 'bb4795c6-6f68-4b71-b544-56bbf79363d1',
    name: 'Kem cheese',
    price: 9000,
    available: true,
  },
  {
    id: '07d9f225-bd39-41ba-a4dc-4ca569eb5592',
    name: 'Trân châu trắng',
    price: 6000,
    available: true,
  },
];

const SIZES: Array<{ size: Size; extraPrice: number }> = [
  { size: Size.S, extraPrice: 0 },
  { size: Size.M, extraPrice: 5000 },
  { size: Size.L, extraPrice: 10000 },
];

const PRODUCTS = [
  {
    id: '6b3d8d25-b9a4-4c1f-909c-d9c9162ec640',
    name: 'Cà phê sữa đá',
    description: 'Cà phê pha phin cùng sữa đặc',
    category: 'coffee',
    basePrice: 29000,
    stock: 30,
    available: true,
    imageUrl: '/images/menu/ca-phe-sua-da.svg',
  },
  {
    id: '449c4a1e-0695-4e3e-9331-420516de51b0',
    name: 'Cà phê đen đá',
    description: 'Cà phê phin truyền thống đậm vị',
    category: 'coffee',
    basePrice: 25000,
    stock: 25,
    available: true,
    imageUrl: '/images/menu/ca-phe-den-da.svg',
  },
  {
    id: 'c629f191-7aae-45af-b83b-5237f689f14c',
    name: 'Bạc xỉu',
    description: 'Sữa tươi hòa quyện cùng cà phê phin thơm nhẹ',
    category: 'coffee',
    basePrice: 32000,
    stock: 18,
    available: true,
    imageUrl: '/images/menu/bac-xiu.svg',
  },
  {
    id: '59b06b02-57ea-4744-90ef-488114e99fca',
    name: 'Trà đào',
    description: 'Trà đào thanh mát',
    category: 'tea',
    basePrice: 35000,
    stock: 12,
    available: false,
    imageUrl: '/images/menu/tra-dao.svg',
  },
  {
    id: '4252f4cb-235e-4f28-9225-b8a1a1b86ffd',
    name: 'Trà vải',
    description: 'Trà đen ủ lạnh kết hợp trái vải ngọt thanh',
    category: 'tea',
    basePrice: 36000,
    stock: 20,
    available: true,
    imageUrl: '/images/menu/tra-vai.svg',
  },
  {
    id: 'e4605e47-62a6-48ea-899b-50e7badc041a',
    name: 'Trà chanh',
    description: 'Trà xanh chanh tươi giải nhiệt',
    category: 'tea',
    basePrice: 25000,
    stock: 0,
    available: true,
    imageUrl: '/images/menu/tra-chanh.svg',
  },
  {
    id: 'f6f36062-6361-44d5-8fbb-39fa02f0a2ec',
    name: 'Sinh tố bơ',
    description: 'Bơ sáp xay mịn béo ngậy cùng sữa',
    category: 'smoothie',
    basePrice: 42000,
    stock: 15,
    available: true,
    imageUrl: '/images/menu/sinh-to-bo.svg',
  },
  {
    id: '03641a70-b29a-4926-8a7b-85870b19f7f7',
    name: 'Sinh tố xoài',
    description: 'Xoài chín vàng xay mát lạnh tự nhiên',
    category: 'smoothie',
    basePrice: 40000,
    stock: 24,
    available: true,
    imageUrl: '/images/menu/sinh-to-xoai.svg',
  },
  {
    id: 'e4b222e8-7592-4e64-a873-a24fda03625c',
    name: 'Sinh tố dâu',
    description: 'Dâu tây tươi xay chua ngọt hài hòa',
    category: 'smoothie',
    basePrice: 44000,
    stock: 10,
    available: true,
    imageUrl: '/images/menu/sinh-to-dau.svg',
  },
];

async function seedDefaultUsers() {
  const isProd = process.env.NODE_ENV === 'production';

  const rawStaffEmail = process.env.SEED_STAFF_EMAIL || 'staff@brewlite.local';
  const staffPassword = process.env.SEED_STAFF_PASSWORD;
  const rawManagerEmail =
    process.env.SEED_MANAGER_EMAIL || 'manager@brewlite.local';
  const managerPassword = process.env.SEED_MANAGER_PASSWORD;

  if (!staffPassword || !managerPassword) {
    if (!isProd) {
      console.warn(
        'Thiếu SEED_STAFF_PASSWORD hoặc SEED_MANAGER_PASSWORD: bỏ qua seed tài khoản; vẫn tạo dữ liệu menu.',
      );
      return;
    }
    throw new Error(
      'Thiếu SEED_STAFF_PASSWORD hoặc SEED_MANAGER_PASSWORD trong biến môi trường production.',
    );
  }

  const { staffEmail, managerEmail } = validateSeedCredentials(
    rawStaffEmail,
    rawManagerEmail,
    staffPassword,
    managerPassword,
    isProd,
  );

  const [staffHash, managerHash] = await Promise.all([
    bcrypt.hash(staffPassword, 10),
    bcrypt.hash(managerPassword, 10),
  ]);

  await prisma.user.upsert({
    where: { email: staffEmail },
    update: {},
    create: {
      email: staffEmail,
      name: 'Nhân viên quầy BrewLite',
      passwordHash: staffHash,
      role: Role.STAFF,
    },
  });

  await prisma.user.upsert({
    where: { email: managerEmail },
    update: {},
    create: {
      email: managerEmail,
      name: 'Quản lý BrewLite',
      passwordHash: managerHash,
      role: Role.MANAGER,
    },
  });
}

async function seedCatalog() {
  for (const topping of TOPPINGS) {
    await prisma.topping.upsert({
      where: { id: topping.id },
      update: {}, // Chỉ tạo mới, không ghi đè danh mục đã vận hành.
      create: topping,
    });
  }

  for (const product of PRODUCTS) {
    await prisma.product.upsert({
      where: { id: product.id },
      update: {}, // Không reset stock/giá/available khi seed lại.
      create: product,
    });

    for (const sizeItem of SIZES) {
      await prisma.productSize.upsert({
        where: {
          productId_size: {
            productId: product.id,
            size: sizeItem.size,
          },
        },
        update: {}, // Không tự cập nhật giá kích cỡ khi seed lại.
        create: {
          productId: product.id,
          size: sizeItem.size,
          extraPrice: sizeItem.extraPrice,
        },
      });
    }

    for (const topping of TOPPINGS) {
      await prisma.productTopping.upsert({
        where: {
          productId_toppingId: {
            productId: product.id,
            toppingId: topping.id,
          },
        },
        update: {},
        create: {
          productId: product.id,
          toppingId: topping.id,
        },
      });
    }
  }
}

async function main() {
  await seedDefaultUsers();
  await seedCatalog();
}

main()
  .catch((error) => {
    console.error('Seed dữ liệu thất bại:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
