import './globals.css';

export const metadata = {
  title: 'VaxtAl.az — Diş Klinikaları və Gözəllik Mərkəzləri SaaS',
  description: 'Mobil randevu, WhatsApp və Instagram avtomatlaşdırma platforması',
};

export default function RootLayout({ children }) {
  return (
    <html lang="az">
      <body>{children}</body>
    </html>
  );
}
