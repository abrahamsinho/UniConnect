/** Marca de UniConnect: una "U" en dos tonos de verde azulado. */
export default function Logo({ size = 40 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <path d="M8 6h14v30a10 10 0 0 0 20 0V6h14v30a24 24 0 0 1-48 0z" fill="#0a6f78" />
      <path d="M8 34c6 12 16 14 26 10 8-3 14-8 22-6a24 24 0 0 1-48-4z" fill="#13aaa5" />
    </svg>
  )
}
