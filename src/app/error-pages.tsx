import { Link, useRouteError } from 'react-router-dom'
import { Button, buttonClass } from '@/components/ui/button'

export function NotFoundPage() {
  return (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      <div>
        <p className="text-5xl font-bold text-primary">404</p>
        <h1 className="mt-3 text-2xl font-bold">Không tìm thấy trang này</h1>
        <p className="mt-2 text-muted">Đường dẫn có thể đã thay đổi hoặc bị gõ nhầm.</p>
        <Link to="/" className={buttonClass('primary', 'mt-6')}>Về trang chủ</Link>
      </div>
    </main>
  )
}

export function RouteErrorPage() {
  console.error(useRouteError())
  return (
    <div role="alert" className="grid min-h-[60dvh] place-items-center p-6 text-center">
      <div>
        <h1 className="text-2xl font-bold">Trang này gặp sự cố</h1>
        <p className="mt-2 text-muted">Dữ liệu của bạn không bị mất. Hãy tải lại để tiếp tục.</p>
        <Button className="mt-6" onClick={() => window.location.reload()}>Tải lại trang</Button>
      </div>
    </div>
  )
}
