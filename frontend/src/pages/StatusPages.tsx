import { Link } from 'react-router';
import { FlapWord } from '../components/Flap';
import { usePageTitle } from '../hooks/usePageTitle';

/** Shown for any address the site doesn't know, such as a mistyped link. */
export function NotFoundPage() {
  usePageTitle('Page not found');
  return (
    <section aria-labelledby="not-found-title" className="grid max-w-2xl gap-5 py-10">
      <FlapWord text="404" label="Error 404" size="xl" />
      <h1 id="not-found-title" className="font-board text-3xl font-semibold sm:text-4xl">
        This stop isn’t on the map
      </h1>
      <p className="text-lg text-muted">
        The link might be old, or there&apos;s a typo in the address. Error 404 means the page doesn&apos;t exist.
      </p>
      <div className="flex flex-wrap gap-3">
        <Link to="/" className="btn-primary">
          Go to the home page
        </Link>
      </div>
    </section>
  );
}
