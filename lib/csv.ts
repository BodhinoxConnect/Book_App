/** CSV that Excel opens with Telugu intact. Text that Excel would run as a formula gets a leading quote. */
export const csv = (rows: (string | number)[][]) =>
  "\ufeff" + rows.map((row) => row.map((cell) => {
    const text = typeof cell === "string" && /^[=+\-@\t\r]/.test(cell) ? `'${cell}` : String(cell);
    return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  }).join(",")).join("\r\n");
