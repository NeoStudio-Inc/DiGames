import { router } from '@inertiajs/react'
import { Button, type ButtonProps } from 'antd'

type ActionLinkProps = Omit<ButtonProps, 'onClick' | 'href'> & { href: string }

export function ActionLink({ href, ...props }: ActionLinkProps) {
  return (
    <Button
      {...props}
      href={href}
      onClick={(event) => {
        if (
          event.defaultPrevented ||
          event.metaKey ||
          event.ctrlKey ||
          event.altKey ||
          event.shiftKey ||
          event.button !== 0
        )
          return
        event.preventDefault()
        router.visit(href)
      }}
    />
  )
}
