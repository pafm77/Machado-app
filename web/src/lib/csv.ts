export type Cell = string | number;

/** CSV para Excel em pt-PT: separador ';', vírgula decimal, BOM UTF-8 e sem fórmulas injetadas. */
export function toCsv(rows: Cell[][]): string {
  const cell = (value: Cell) => {
    let text = typeof value === 'number' ? value.toFixed(2).replace('.', ',') : value;
    if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
  };
  return `\uFEFF${rows.map((row) => row.map(cell).join(';')).join('\r\n')}\r\n`;
}
