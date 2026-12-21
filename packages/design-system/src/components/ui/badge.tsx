import { cn } from "cn"

function Badge({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="badge"
      className={cn(
        "inline-flex h-5 w-fit shrink-0 items-center justify-center rounded-full bg-muted px-2 text-xs leading-none font-medium whitespace-nowrap text-muted-foreground",
        className
      )}
      {...props}
    />
  )
}

export { Badge }
