export const platforms = {
  WhatsApp: "#087e48",
  Instagram: "#bb235c",
  FAQ: "#ffcc36",
  Telegram: "#0076ac",
  TikTok: "#131729",
  Discord: "#5158cf",
  Email: "#184cbb",
  Website: "#ff912e",
  "Custom Link": "#164fd3",
};
export function destination({ kind, target, message }) {
  if (kind === "FAQ") return "#faq";
  if (!target || /[\x00-\x1f\\]/.test(target)) return "";
  if (kind === "WhatsApp") {
    const n = target.replace(/\D/g, "").replace(/^0/, "62");
    return /^\+?[\d ()-]+$/.test(target) &&
      /^[1-9]\d{7,14}$/.test(n) &&
      !target.startsWith("00")
      ? "https://wa.me/" + n + "?text=" + encodeURIComponent(message)
      : "";
  }
  if (kind === "Instagram") {
    const username = target
      .replace(/^https:\/\/(www\.)?instagram\.com\//, "")
      .replace(/\/$/, "");
    return /^[\w.]{1,30}$/.test(username) && !/^\.|\.\.|\.$/.test(username)
      ? "https://www.instagram.com/" + username + "/"
      : "";
  }
  if (kind === "Email")
    return /^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(target)
      ? "mailto:" + target + "?subject=" + encodeURIComponent(message)
      : "";
  try {
    const u = new URL(target);
    const hosts = {
      Telegram: ["t.me", "telegram.me"],
      TikTok: [
        "tiktok.com",
        "www.tiktok.com",
        "vm.tiktok.com",
        "vt.tiktok.com",
      ],
      Discord: ["discord.gg", "discord.com"],
    };
    if (hosts[kind] && !hosts[kind].includes(u.hostname)) return "";
    return target.startsWith("https://") &&
      !/\s/.test(target) &&
      !u.username &&
      !u.password
      ? u.href
      : "";
  } catch {
    return "";
  }
}
