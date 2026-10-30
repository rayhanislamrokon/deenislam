import Link from "next/link";

export default function NotFound() {
  return (
    <main className='not-found-page'>
      <section className='not-found-card'>
        <span className='not-found-mark' aria-hidden='true'>404</span>
        <small>PAGE NOT FOUND</small>
        <h1>This page could not be found</h1>
        <p>
          The address may be incorrect, or the page may have been moved. Return
          to Deen Islam and continue exploring trusted Islamic resources.
        </p>
        <Link href='/'>← Back to Home</Link>
      </section>
    </main>
  );
}
