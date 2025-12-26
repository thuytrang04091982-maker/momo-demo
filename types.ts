
export enum TransactionType {
  TRANSFER = 'TRANSFER',
  TOPUP = 'TOPUP',
  WITHDRAW = 'WITHDRAW',
  PAYMENT = 'PAYMENT'
}

export enum TransactionStatus {
  PENDING = 'PENDING',
  COMPLETED = 'COMPLETED',
  REJECTED = 'REJECTED'
}

export interface BankAccount {
  bankName: string;
  accountNumber: string;
  accountName: string;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  title: string;
  amount: number;
  time: string;
  date: string;
  status: TransactionStatus;
  description?: string;
  userId: string;
}

export interface UserProfile {
  id: string;
  name: string;
  phone: string;
  password?: string; // Thêm trường mật khẩu
  balance: number;
  avatar: string;
  bankAccount?: BankAccount;
  isAdmin?: boolean;
}
