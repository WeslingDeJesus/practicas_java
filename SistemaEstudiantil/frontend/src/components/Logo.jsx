/** Logotipo de SIGE (birrete). */
export default function Logo({ className }) {
  return (
    <svg className={className} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="#0f6b63" />
      <path d="M32 14 8 25l24 11 20-9.2V40h4V25L32 14Z" fill="#fff" />
      <path d="M18 33v8c0 4 6.3 8 14 8s14-4 14-8v-8l-14 6.4L18 33Z" fill="#f5c451" />
    </svg>
  )
}
