export const Roles = ['DONOR', 'NGO', 'VOLUNTEER', 'ADMIN'] as const;
export type RoleName = (typeof Roles)[number];