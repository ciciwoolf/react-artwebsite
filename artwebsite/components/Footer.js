import React from 'react';
import styles from './footer.module.css';

const LINKS = [
  { href: 'https://github.com/ciciwoolf', label: 'GitHub' },
  { href: 'https://codepen.io/Cici-Woolf', label: 'CodePen' },
  { href: 'https://www.linkedin.com/in/christinewoolf/', label: 'LinkedIn' },
];

export const Footer = () => {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <nav aria-label="Elsewhere" className={styles.links}>
          {LINKS.map((link) => (
            <a key={link.href} href={link.href} className={styles.link}>
              {link.label}
            </a>
          ))}
        </nav>
      </div>
      <p className={styles.version}>
        © C. Woolf {new Date().getFullYear()}
      </p>
    </footer>
  );
};
