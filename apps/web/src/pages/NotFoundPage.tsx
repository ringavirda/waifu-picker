import { Link } from "react-router";

export function NotFoundPage() {
  return (
    <div className="space-y-4 py-16 text-center">
      <p className="text-primary text-6xl font-black italic">404</p>
      <h1 className="text-3xl font-bold tracking-tight">Page not found</h1>
      <Link to="/" className="btn">
        Back to the home page
      </Link>
    </div>
  );
}
