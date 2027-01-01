# Leitner Box

A Persian-language flashcard app built with React, TypeScript and Vite for the Web Programming course at Sharif University of Technology.

[راهنمای فارسی](#persian)

## Try a review session

1. Create a deck. Add a question and answer, or hide a term inside `[[double brackets]]` to make a cloze card.
2. Start a review. A correct answer moves the card one box forward, up to box five. An incorrect answer returns it to box one.
3. Turn on test mode to see intervals of 1, 2, 4, 8 and 16 **minutes** instead of days. This is useful when demonstrating the scheduler.

The app supports timed reviews, a written quiz, search and session recovery after refresh. Data lives in the browser's local storage. Export a JSON backup before clearing browser data or switching devices.

## Run locally

Use Node.js and pnpm. From the repository root, run:

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the URL printed by Vite. Run `pnpm typecheck` to check the TypeScript source, then `pnpm build` to create the production bundle in `dist/`. Use `pnpm preview` to serve that bundle locally.

## Code guide

- [Review scheduling](src/logic/leitner.ts) — box transitions and intervals
- [Cloze cards](src/logic/cloze.ts) — parsing and card generation
- [Persistence](src/logic/storage.ts) — local data and import validation
- [Session UI](src/pages/StudyPage.tsx) — study flow and controls

---

<a id="persian"></a>

# اپلیکیشن جعبه لایتنر (Leitner Box)

تمرین دوم درس برنامه‌سازی وب — دانشگاه صنعتی شریف (نیم‌سال پاییز ۱۴۰۵)

## ویژگی‌ها
- مدیریت کامل مجموعه‌ها و فلش‌کارت‌ها (معمولی و جای خالی `[[Cloze]]`)
- پیاده‌سازی دقیق الگوریتم جعبه لایتنر (۵ جعبه با فواصل ۱، ۲، ۴، ۸ و ۱۶ روز + حالت آزمایشی دقیقه‌ای)
- جلسه مطالعه با قابلیت ادامه پس از رفرش صفحه و پایان زودهنگام
- حالت زمان‌دار ۱۵ ثانیه‌ای مقاوم در برابر تغییر تب و کلیک‌های سریع
- جست‌وجوی هم‌زمان و فیلتر وضعیت مرور در صفحه «همه کارت‌ها»
- خروجی و ورود داده‌ها با فرمت JSON همراه با اعتبارسنجی
- ذخیره‌سازی خودکار در `LocalStorage` و مقاومت در برابر داده‌های خراب
- **قابلیت‌های امتیازی:** Undo/Redo در جلسات عادی و آزمون نوشتاری مستقل

## نصب و اجرا
```bash
pnpm install
pnpm dev
```

## بررسی تایپ‌ها و ساخت نسخه نهایی
```bash
pnpm typecheck
pnpm build
```

## ساختار پروژه
- `src/types/` — تعریف تایپ‌ها و اینترفیس‌ها
- `src/logic/` — منطق مستقل لایتنر، کارت جای خالی و ذخیره‌سازی
- `src/context/` — مدیریت وضعیت سراسری برنامه
- `src/pages/` — صفحات اصلی (مجموعه‌ها، جزئیات مجموعه، جلسه مطالعه، همه کارت‌ها، تنظیمات، آزمون نوشتاری)
- `src/components/` — کامپوننت‌های مشترک رابط کاربری
- `src/styles/` — متغیرهای CSS و استایل‌های واکنش‌گرا
