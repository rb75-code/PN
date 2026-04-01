export function generateDescription(category: string): string {
  const lower = category.toLowerCase();
  if (lower.includes("social"))
    return "This screenshot appears to show a conversation or messaging interface where users exchange messages within a social or communication application.";
  if (lower.includes("work"))
    return "This screenshot appears to display productivity related content such as documents, tools, or workspace interfaces used for professional tasks.";
  if (lower.includes("media"))
    return "This screenshot appears to contain visual or entertainment content such as videos, media players, or multimedia related interfaces.";
  if (lower.includes("code"))
    return "This screenshot appears to contain programming related content such as code snippets, development tools, or software engineering resources.";
  if (lower.includes("shopping"))
    return "This screenshot appears to display an online shopping interface showing products, prices, and e-commerce related information.";
  return "This screenshot appears to contain mobile application interface elements and general screen content.";
}

export function generateTags(category: string): string[] {
  const lower = category.toLowerCase();
  if (lower.includes("social")) return ["chat", "messages", "conversation", "social", "communication"];
  if (lower.includes("work")) return ["productivity", "documents", "workspace", "tasks", "work"];
  if (lower.includes("code")) return ["programming", "development", "software", "code", "engineering"];
  if (lower.includes("shopping")) return ["shopping", "product", "store", "ecommerce", "price"];
  if (lower.includes("media")) return ["video", "media", "entertainment", "player", "content"];
  return ["screenshot", "mobile", "app", "interface"];
}
