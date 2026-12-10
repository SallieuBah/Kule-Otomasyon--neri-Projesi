const P = (d: string) => ({ className = 'w-5 h-5' }: { className?: string }) =>
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className}><path d={d} /></svg>;

export const IconMap = P('M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z');
export const IconCloud = P('M7 18a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 9a4.5 4.5 0 0 1 0 9H7zM9 21v-1m3 1v-1m3 1v-1');
export const IconFan = P('M12 12m-1.5 0a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0M12 10.5C12 6 13 3 15.5 3S19 6 13.5 11M13.5 12c4.5 0 7.5 1 7.5 3.5S18 19 13 13.5M12 13.5c0 4.5-1 7.5-3.5 7.5S5 18 10.5 13M10.5 12C6 12 3 11 3 8.5S6 5 11 10.5');
export const IconCoin = P('M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM14.5 9.5c-.4-.9-1.4-1.5-2.5-1.5-1.5 0-2.5.8-2.5 2s1 1.7 2.5 2 2.5.8 2.5 2-1 2-2.5 2c-1.1 0-2.1-.6-2.5-1.5M12 6.5v1.5m0 8v1.5');
export const IconChart = P('M4 20V10m6 10V4m6 16v-7m4 7H2');
export const IconCheck = P('M5 12.5l4.5 4.5L19 7.5');
export const IconAlert = P('M12 9v4m0 3.5v.01M10.3 3.9 2.5 18a2 2 0 0 0 1.7 3h15.6a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z');
export const IconInfo = P('M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5m0-8.5v.01');
export const IconPlus = P('M12 5v14M5 12h14');
export const IconTrash = P('M4 7h16M10 11v6m4-6v6M6 7l1 13h10l1-13M9 7V4h6v3');
export const IconDownload = P('M12 4v11m0 0-4-4m4 4 4-4M5 20h14');
export const IconCopy = P('M9 9h10v12H9zM5 15V3h10');
export const IconFolder = P('M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z');
export const IconSave = P('M5 3h11l3 3v15H5zM8 3v5h7V3M8 21v-7h8v7');
export const IconArrowL = P('M19 12H5m6-6-6 6 6 6');
export const IconArrowR = P('M5 12h14m-6-6 6 6-6 6');
export const IconSearch = P('M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zm9 3-4.3-4.3');
export const IconLeaf = P('M5 19c0-8 5-14 15-15-1 10-7 15-15 15zm0 0 7-7');
export const IconClock = P('M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zm0-13v4l3 2');
export const IconBolt = P('M13 2 4 14h7l-1 8 9-12h-7l1-8z');
export const IconUpload = P('M12 20V9m0 0-4 4m4-4 4 4M5 4h14');
export const IconImage = P('M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9.5v.01');
