export interface MindMapNode {
  id: string;
  text: string;
  children: MindMapNode[];
}

export interface MindMapData {
  title: string;
  root: MindMapNode;
}

export interface MindMap {
  id: string;
  userId: string | null;
  title: string;
  data: MindMapData;
  createdAt: string;
  updatedAt: string;
}

export interface User {
  id: string;
  username: string;
  passwordHash: string;
  createdAt: string;
}

export interface GenerateRequest {
  topic: string;
}

export interface GenerateResponse {
  title: string;
  root: MindMapNode;
}
