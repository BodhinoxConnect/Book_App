const PATHS = {
  back: <path d="m14.5 5-7 7 7 7" />,
  library: <><path d="M5 4.5h3.5v15H5zM8.5 4.5H12v15H8.5z" /><path d="m13.7 6.1 3.4-.9 3.6 13.6-3.4.9z" /></>,
  camera: <><path d="M4.5 8H7l2-2.8h6L17 8h2.5A1.5 1.5 0 0 1 21 9.500v8a1.500 1.500 0 0 1-1.500 1.500h-15A1.500 1.500 0 0 1 3 17.500v-8A1.500 1.500 0 0 1 4.500 8Z" /><circle cx="12" cy="13" r="3.400" /></>,
  lent: <><circle cx="9.500" cy="8" r="3.500" /><path d="M3 19.500c.4-3.500 3-5.500 6.500-5.500 1.300 0 2.500.3 3.500.8M15 18h6m-2.500-2.500L21 18l-2.500 2.500" /></>,
  check: <><circle cx="12" cy="12" r="8.500" /><path d="m8.300 12.300 2.600 2.600 4.900-5.300" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  more: <><circle cx="12" cy="5.500" r="1" fill="currentColor" /><circle cx="12" cy="12" r="1" fill="currentColor" /><circle cx="12" cy="18.500" r="1" fill="currentColor" /></>,
  search: <><circle cx="11" cy="11" r="6.500" /><path d="m16 16 4.500 4.500" /></>,
  edit: <path d="m5 19 .8-3.800L16.500 4.500l3 3L8.800 18.200 5 19Zm9.500-12.500 3 3" />,
  download: <path d="M12 4v11m-4.500-4.500L12 15l4.500-4.500M5 19.500h14" />,
  out: <path d="M14 4.500H6.500v15H14M10.500 12H21m-3.500-3.500L21 12l-3.500 3.500" />,
  photo: <><rect x="4" y="4.500" width="16" height="15" rx="3" /><circle cx="9" cy="9.500" r="1.500" /><path d="m5 17 4.500-4 3 2.500 3-3 4 3.800" /></>,
  crop: <path d="M7 3v14h14M3 7h14v14" />,
  turn: <path d="M19.500 12a7.500 7.500 0 1 1-2.300-5.400M19.500 3.500v4h-4" />,
  wand: <><path d="m4.500 19.500 9-9M12 9l3 3" /><path d="M17.500 3.500v4m-2-2h4M20 11.500v3m-1.500-1.500h3M9.500 4v3M8 5.500h3" /></>,
  full: <path d="M4.500 9V6A1.500 1.500 0 0 1 6 4.500h3m6 0h3A1.500 1.500 0 0 1 19.500 6v3m0 6v3a1.500 1.500 0 0 1-1.500 1.500h-3m-6 0H6A1.500 1.500 0 0 1 4.500 18v-3" />,
  dice: <><rect x="4.500" y="4.500" width="15" height="15" rx="4" /><path d="M9 9h.01M15 9h.01M12 12h.01M9 15h.01M15 15h.01" strokeWidth="2.400" /></>,
  filter: <path d="M4 7.500h9m5 0h2M4 16.500h2m5 0h9M15.500 5a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5ZM8.500 14a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5Z" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
};

export function Icon({ name, size = 24 }: { name: keyof typeof PATHS; size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {PATHS[name]}
    </svg>
  );
}
