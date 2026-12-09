export function getPermissions(): string[] {
  return JSON.parse(localStorage.getItem("permissions") || "[]");
}

export function hasPermission(permission: string) {
  const permissions = getPermissions();
  return permissions.includes(permission);
}
