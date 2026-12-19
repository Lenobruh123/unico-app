export const UNVERIFIED_ORDER_LIMIT = 200000;
export const KNOSPAY_FEE_RATE = 0.05;

export const DEMO_USERS = [
  {
    id: 'u-demo-thpt',
    name: 'Nguyễn Minh Quân',
    role: 'Học sinh THPT',
    school: 'THPT Tùng Thiện',
    contact: 'minhquan.11a1@tungthien.edu.vn',
    verifiedMethod: 'card_and_face',
    verified: true,
    createdAt: '2026-12-01T08:00:00.000Z'
  },
  {
    id: 'u-demo-uni',
    name: 'Trần Đăng Khoa',
    role: 'Sinh viên ĐH-CĐ',
    school: 'ĐH Bách Khoa Hà Nội',
    contact: 'khoa.td@hust.edu.vn',
    verifiedMethod: 'edu_email',
    verified: true,
    createdAt: '2026-12-01T08:30:00.000Z'
  },
  {
    id: 'u-demo-admin',
    name: 'Lê Hoàng Nam',
    role: 'Quản trị viên UniCo',
    school: 'Ban Điều Hành UniCo',
    contact: 'admin@unico.edu.vn',
    verifiedMethod: 'edu_email',
    verified: true,
    isAdmin: true,
    createdAt: '2026-12-01T07:00:00.000Z'
  }
];

export const ADMIN_DEMO_USER = DEMO_USERS[2];

export const DEFAULT_FAVORITE_IDS_BY_USER = {
  'u-demo-thpt': [
    'prod-1', 'prod-4', 'prod-6', 'prod-7', 'prod-15', 'prod-16',
    'prod-24', 'prod-25', 'prod-28', 'prod-34', 'prod-40', 'prod-48',
    'prod-49', 'prod-51', 'prod-56', 'prod-60', 'prod-64', 'prod-66'
  ],
  'u-demo-uni': [
    'prod-2', 'prod-8', 'prod-10', 'prod-11', 'prod-17', 'prod-21',
    'prod-22', 'prod-27', 'prod-35', 'prod-43', 'prod-45', 'prod-46',
    'prod-52', 'prod-55', 'prod-57', 'prod-62', 'prod-63', 'prod-64',
    'prod-65', 'prod-71'
  ],
  'u-demo-admin': ['prod-1', 'prod-2', 'prod-6', 'prod-15'],
  guest: [
    'prod-1', 'prod-2', 'prod-5', 'prod-19', 'prod-22', 'prod-62', 'prod-64', 'prod-65'
  ]
};

export const PRELOAD_PRODUCT_IMAGES = [
  './products/prod-01.jpg',
  './products/prod-02.jpg',
  './products/prod-03.jpg',
  './products/prod-04.jpg',
  './products/prod-05.jpg',
  './products/prod-06.jpg',
  './products/prod-07.jpg',
  './products/prod-08.jpg'
];
