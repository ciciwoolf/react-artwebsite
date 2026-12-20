import { Homemade_Apple, Cormorant_Garamond } from 'next/font/google';
import './globals.css';

const signature = Homemade_Apple({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-signature',
  display: 'swap',
});

const serif = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  style: ['normal', 'italic'],
  variable: '--font-serif',
  display: 'swap',
});

export const metadata = {
  title: "The Art of Cici Woolf",
  description: "Cici Woolf's Digital Art Portfolio.",
  keywords: "art, software, Christine Woolf, Cici Woolf, paintings",
  author: "Christine 'Cici' Woolf",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${signature.variable} ${serif.variable}`}>
      <body>{children}</body>
    </html>
  );
}
