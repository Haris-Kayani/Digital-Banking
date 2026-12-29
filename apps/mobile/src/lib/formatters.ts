export function maskIbanShort(iban: string): string {
  const clean = iban.replace(/\s+/g, "");
  if (clean.length < 12) return clean;
  return `${clean.slice(0, 4)} ${clean.slice(4, 8)} •••• ${clean.slice(-4)}`;
}

export function formatIbanGrouped(iban: string): string {
  const clean = iban.replace(/\s+/g, "");
  return clean.replace(/(.{4})/g, "$1 ").trim();
}

export function formatTransactionDate(isoString: string): string {
  const date = new Date(isoString);
  const now = new Date();
  const isSameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  const time = date.toLocaleTimeString("en-PK", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

  if (isSameDay) {
    return `Today, ${time}`;
  }

  const dayStr = date.toLocaleDateString("en-PK", {
    day: "numeric",
    month: "short",
  });
  return `${dayStr}, ${time}`;
}

export function getGreeting(fullName?: string): string {
  const hour = new Date().getHours();
  const prefix =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const firstName = fullName?.trim().split(/\s+/)[0];
  return firstName ? `${prefix}, ${firstName}` : prefix;
}

export function createIdempotencyKey(): string {
  const rand = () => Math.random().toString(16).slice(2, 10);
  return `ubk-${Date.now().toString(16)}-${rand()}-${rand()}`;
}

export function formatMobileInput(raw: string): string {
  const digits = raw.replace(/[^\d]/g, "");
  let subscriber = digits;
  if (subscriber.startsWith("92")) subscriber = subscriber.slice(2);
  else if (subscriber.startsWith("0")) subscriber = subscriber.slice(1);
  subscriber = subscriber.slice(0, 10);

  if (subscriber.length === 0) return "";
  if (subscriber.length <= 3) return subscriber;
  return `${subscriber.slice(0, 3)}-${subscriber.slice(3)}`;
}
