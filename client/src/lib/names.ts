// "Rahim Uddin" -> "Rahim", for buttons like "Book Rahim"
export function firstName(name: string) {
  return name.trim().split(/\s+/)[0] ?? name;
}

// "Rahim Uddin" -> "RU", for the round picture when there is no photo
export function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}
