import Link from 'next/link';

export default function NotFound() {
  return (
    <div style={{ textAlign: 'center', padding: '50px' }}>
      <h1>404 - Página no encontrada</h1>
      <p>Lo sentimos, la página que buscas no existe.</p>
      <Link href="/" style={{ color: '#2f75ff', marginTop: '20px', display: 'inline-block' }}>
        Volver al inicio
      </Link>
    </div>
  );
}