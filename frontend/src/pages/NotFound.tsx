import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="wrap grid min-h-[60vh] place-items-center py-20 text-center">
      <div>
        <div className="font-mono text-sm text-mint-400">404</div>
        <h1 className="mt-3 font-display text-4xl font-bold sm:text-5xl">That page doesn&rsquo;t exist.</h1>
        <p className="mt-4 text-mist">The link may be old or mistyped.</p>
        <Link to="/" className="btn btn-primary mt-8">Back to the start</Link>
      </div>
    </div>
  );
}
