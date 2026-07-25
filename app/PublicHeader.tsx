import Link from "next/link";

export default function PublicHeader() {
  return (
    <header className="public-header">
      <Link className="brand" href="/" aria-label="CBMC Life Retreat home">
        <span className="brand-mark" aria-hidden="true">
          C
        </span>
        <span>
          <strong>CBMC</strong>
          <small>Life Retreat</small>
        </span>
      </Link>
      <nav aria-label="Event navigation">
        <Link href="/#details">Event details</Link>
        <Link href="/register">Register</Link>
        <Link className="admin-link" href="/admin">
          Admin portal
        </Link>
      </nav>
    </header>
  );
}
