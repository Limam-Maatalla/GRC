# GRC Shield | Pure TypeScript + Tailwind CSS Full-Stack Platform

منصة متكاملة لإدارة الأصول المعلوماتية (Asset Inventory)، وسجل المخاطر (Risk Register) مع الحساب التلقائي للخسارة السنوية المتوقعة (ALE)، ولوحة تحكم تصنيف البيانات، مبنية بالكامل بـ **TypeScript** مع لغة التنسيق **Tailwind CSS** (`tailwind.config.ts`، `postcss.config.ts`، و`src/index.css`).

## طريقة التشغيل

### 1. الخادم (`backend` - TypeScript)
```bash
cd backend
cp .env.example .env
npm install
npm run typecheck
npm run seed
npm run dev
```

### 2. الواجهة الأمامية (`frontend` - React + TypeScript + Tailwind CSS)
```bash
cd frontend
npm install
npm run typecheck
npm run dev
```
