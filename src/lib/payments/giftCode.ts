/** A fresh gift code (CEYO-XXXXX-XXXXX) from an alphabet without look-alike characters. */
export function newGiftCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  const part = (offset: number) => Array.from(bytes.slice(offset, offset + 5), (byte) => alphabet[byte % alphabet.length]).join("");
  return `CEYO-${part(0)}-${part(5)}`;
}
