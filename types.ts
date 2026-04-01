export interface Screenshot {
  id: string;
  numericId: number;
  imageUrl: string;
  category: string;
  description: string;
  tags: string[];
  dateCaptured: string;
  width: number;
  height: number;
  folderId?: string;
  deletedAt?: string;
  hidden?: boolean;
  hiddenFolderId?: string;
}

export interface Folder {
  id: string;
  name: string;
  isDefault: boolean;
  description?: string;
  deletedAt?: string;
}

export interface HiddenFolder {
  id: string;
  name: string;
  password: string;
}

export interface UserSession {
  email: string;
  username: string;
}

export const VALID_USERS = [
  { email: "Rahul@nmims.in", username: "Rahul", password: "Rahul123" },
  { email: "Srinidi@nmims.in", username: "Srinidi", password: "Srinidi123" },
  { email: "Apurva@nmims.in", username: "Apurva", password: "Apurva123" },
];

export const DEFAULT_CATEGORIES: { name: string; description: string }[] = [];
