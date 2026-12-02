import './globals.css';

export const metadata = {
  title: 'Bishú',
  description: 'Catálogo de joyería y accesorios de Bishú.'
};

export default function RootLayout({children}) {
  return <html lang="es-AR"><body>{children}</body></html>;
}
