import { StorefrontError } from '~/storefront/error_page'

export default function Forbidden() {
  return (
    <StorefrontError
      status={403}
      title="Доступ обмежено"
      description="У вашого облікового запису немає доступу до цієї сторінки."
    />
  )
}
