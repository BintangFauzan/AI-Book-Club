type LogLevel = 'info' | 'warn' | 'error';

/** Menambahkan tag di depan pesan agar log mudah difilter per modul. */
function formatLog(tag: string, message: string): string {
  return `[${tag}] ${message}`;
}

/** Mencetak pesan ke console sesuai level; dipakai oleh seluruh helper log di bawah. */
function log(level: LogLevel, tag: string, message: string): void {
  const formatted = formatLog(tag, message);
  if (level === 'error') {
    console.error(formatted);
  } else if (level === 'warn') {
    console.warn(formatted);
  } else {
    console.log(formatted);
  }
}

/** Mencatat bahwa sebuah proses akan dimulai, dengan akhiran "...". */
export function logStart(tag: string, message: string): void {
  log('info', tag, `Starting ${message}...`);
}

/** Mencatat pesan informasi apa adanya tanpa tambahan teks. */
export function logInfo(tag: string, message: string): void {
  log('info', tag, message);
}

/** Mencatat bahwa sebuah proses berhasil, dengan akhiran "successful". */
export function logSuccess(tag: string, message: string): void {
  log('info', tag, `${message} successful`);
}

/** Mencatat bahwa sebuah proses selesai, dengan akhiran "completed". */
export function logComplete(tag: string, message: string): void {
  log('info', tag, `${message} completed`);
}

/** Mencatat pesan peringatan pada level warn. */
export function logWarn(tag: string, message: string): void {
  log('warn', tag, message);
}

/**
 * Mencatat error beserta detail opsional: nama fungsi, alasan, dan stack trace.
 * Setiap detail ditulis pada baris log terpisah agar mudah dibaca.
 */
export function logError(
  tag: string,
  message: string,
  opts?: { functionName?: string; reason?: string; stack?: string | undefined },
): void {
  log('error', tag, `ERROR: ${message}`);
  if (opts?.functionName) {
    log('error', tag, `Function: ${opts.functionName}`);
  }
  if (opts?.reason) {
    log('error', tag, `Reason: ${opts.reason}`);
  }
  if (opts?.stack) {
    log('error', tag, `Stack: ${opts.stack}`);
  }
}

/** Mencatat nilai masukan sebuah fungsi dengan label, untuk kebutuhan debugging. */
export function logInput(tag: string, label: string, value: unknown): void {
  log('info', tag, `Input ${label}: ${String(value)}`);
}

/** Mencatat nilai keluaran sebuah fungsi dengan label, untuk kebutuhan debugging. */
export function logOutput(tag: string, label: string, value: unknown): void {
  log('info', tag, `Output ${label}: ${String(value)}`);
}
