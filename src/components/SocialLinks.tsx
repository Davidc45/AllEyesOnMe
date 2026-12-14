const LINKS = [
  {
    label: "GitHub",
    href: "https://github.com/Davidc45",
    icon: (
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0016 8c0-4.42-3.58-8-8-8z" />
    ),
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/david-calderon-07554a243/",
    icon: (
      <path d="M14.82 0H1.18C.53 0 0 .52 0 1.16v13.68C0 15.48.53 16 1.18 16h13.64c.65 0 1.18-.52 1.18-1.16V1.16C16 .52 15.47 0 14.82 0zM4.75 13.4H2.4V6h2.35v7.4zM3.58 4.98a1.36 1.36 0 110-2.72 1.36 1.36 0 010 2.72zM13.6 13.4h-2.35V9.8c0-.86-.02-1.96-1.2-1.96-1.2 0-1.38.94-1.38 1.9v3.66H6.32V6h2.26v1.01h.03c.31-.59 1.08-1.2 2.22-1.2 2.38 0 2.82 1.57 2.82 3.6v3.99z" />
    ),
  },
  {
    label: "Email",
    href: "mailto:davidcalderon4000@gmail.com",
    icon: (
      <path d="M1 3a1 1 0 011-1h12a1 1 0 011 1v10a1 1 0 01-1 1H2a1 1 0 01-1-1V3zm1.2.3L8 7.5l5.8-4.2H2.2zM14 4.4L8.3 8.6a.5.5 0 01-.6 0L2 4.4V13h12V4.4z" />
    ),
  },
  {
    label: "Download resume",
    href: "/DavidCalderon_Resume.pdf",
    download: true,
    icon: (
      <>
        <path
          d="M3 1.3h6l4 4v9.4a1 1 0 01-1 1H3a1 1 0 01-1-1V2.3a1 1 0 011-1z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path
          d="M9 1.3v4h4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <line x1="4.3" y1="8.3" x2="10.3" y2="8.3" stroke="currentColor" strokeWidth="1" />
        <line x1="4.3" y1="10.6" x2="10.3" y2="10.6" stroke="currentColor" strokeWidth="1" />
        <line x1="4.3" y1="12.9" x2="8" y2="12.9" stroke="currentColor" strokeWidth="1" />
      </>
    ),
  },
];

export default function SocialLinks() {
  return (
    <div className="flex items-center gap-3.5">
      {LINKS.map(({ label, href, icon, download }) => (
        <a
          key={label}
          href={href}
          download={download}
          target={!download && !href.startsWith("mailto:") ? "_blank" : undefined}
          rel={!download && !href.startsWith("mailto:") ? "noopener noreferrer" : undefined}
          aria-label={label}
          className="text-muted transition-colors hover:text-accent"
        >
          <svg viewBox="0 0 16 16" width="18" height="18" fill="currentColor">
            {icon}
          </svg>
        </a>
      ))}
    </div>
  );
}
