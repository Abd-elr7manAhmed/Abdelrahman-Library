import { NextResponse, type NextRequest } from 'next/server'
import { getLicense } from './license'

// بيشتغل على كل الصفحات والـ API ما عدا ملفات Next الثابتة
export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] }

const MESSAGES: Record<string, string> = {
  expired: 'انتهى الاشتراك، فالموقع متوقف مؤقتاً. تواصل مع المزوّد لتجديد الاشتراك وهيرجع يشتغل على طول.',
  invalid: 'مفتاح الترخيص غير صحيح.',
  'missing-config': 'الترخيص غير مضبوط على الموقع ده.',
}

function page(reason: string) {
  const msg = MESSAGES[reason] ?? 'الموقع متوقف مؤقتاً.'
  return `<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>الموقع متوقف</title>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;font-family:system-ui,sans-serif;background:#f3eee8;color:#1e1215;text-align:center;padding:24px">
<div><h1 style="margin:0 0 12px">الموقع متوقف مؤقتاً</h1><p style="margin:0;line-height:1.8">${msg}</p></div></body></html>`
}

export async function middleware(_req: NextRequest) {
  if (process.env.NODE_ENV !== 'production') return NextResponse.next() // التطوير المحلي
  const s = await getLicense({
    url: process.env.LICENSE_API_URL,
    anon: process.env.LICENSE_API_KEY,
    key: process.env.LICENSE_KEY,
  })
  if (s.ok) return NextResponse.next()
  return new NextResponse(page(s.reason), {
    status: 402,
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },
  })
}
