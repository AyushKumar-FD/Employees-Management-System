import { assetUrl } from "../services/api";

export function getEmployeeAvatar(employee) {
  const seed = encodeURIComponent(employee?.username || employee?.name || `emp-${employee?.id ?? 1}`);
  const fallback = `https://api.dicebear.com/9.x/notionists/svg?seed=${seed}&backgroundColor=b6e3f4,c0aede,d1d4f9,ffd5dc,ffdfbf`;
  // Uploaded / stored photo first; generated avatar when the employee has no photo (or it fails to load)
  return {
    primary: employee?.photo ? assetUrl(employee.photo) : fallback,
    fallback,
  };
}
