import { StorefrontError } from '~/storefront/error_page'

export default function NotFound() {
  return (
    <StorefrontError
      status={404}
      title="Сторінку не знайдено"
      description="Перевірте адресу або поверніться до каталогу."
    />
  )
}
