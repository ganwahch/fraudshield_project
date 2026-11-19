// Shared TypeScript types matching the backend data shapes.

export type Role = "customer" | "analyst" | "admin";

export interface User {
  _id: string;
  name: string;
  email: string;
  role: Role;
  status: "active" | "frozen";
  createdAt: string;
}

export interface Wallet {
  _id: string;
  user: string | User;
  balance: number;
  currency: string;
  status: "active" | "frozen";
}

export interface Transaction {
  _id: string;
  owner: string | User;
  type: "deposit" | "transfer_out" | "transfer_in";
  amount: number;
  counterpartyName: string | null;
  balanceAfter: number;
  description: string;
  flagged: boolean;
  riskScore: number;
  status: "completed" | "flagged" | "blocked";
  createdAt: string;
}

export interface Alert {
  _id: string;
  ruleCode: string;
  message: string;
  severity: "low" | "medium" | "high";
  status: "open" | "resolved";
  user?: User;
  transaction?: Transaction;
  createdAt: string;
}

export interface CaseNote {
  _id: string;
  authorName: string;
  text: string;
  createdAt: string;
}

export interface InvestigationCase {
  _id: string;
  caseNumber: string;
  transaction: Transaction;
  alerts: Alert[];
  customer: User;
  assignedAnalyst?: User | null;
  priority: "low" | "medium" | "high";
  status: "open" | "in_review" | "resolved";
  outcome: "pending" | "fraud" | "legitimate";
  notes: CaseNote[];
  createdAt: string;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pages: number;
}
