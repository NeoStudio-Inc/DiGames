import { StorefrontError } from '~/storefront/error_page'

export default function ServerError({ status }: { status?: number }) {
  return (
    <StorefrontError
      status={status ?? 500}
      title="Сервіс тимчасово недоступний"
      description="Оновіть сторінку за мить або поверніться до каталогу."
    />
  )
}
