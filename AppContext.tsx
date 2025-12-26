
import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Transaction, TransactionType, TransactionStatus, UserProfile, BankAccount } from './types';

interface AppContextType {
  currentUser: UserProfile | null;
  users: UserProfile[];
  transactions: Transaction[];
  register: (name: string, phone: string, password: string) => { success: boolean, message: string };
  login: (phone: string, password: string) => { success: boolean, message: string };
  logout: () => void;
  linkBank: (bank: BankAccount) => void;
  requestTransaction: (type: TransactionType, amount: number, desc?: string) => void;
  adminApprove: (txId: string) => void;
  adminReject: (txId: string, reason: string) => void;
  transfer: (amount: number, recipientPhone: string) => { success: boolean, message: string, recipientName?: string };
  updateUserBalance: (userId: string, newBalance: number) => void;
  adminUpdateUser: (userId: string, updates: Partial<UserProfile>) => void;
  updateProfile: (updates: Partial<UserProfile>) => { success: boolean, message: string };
  deleteUser: (userId: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const [users, setUsers] = useState<UserProfile[]>(() => {
    const saved = localStorage.getItem('momo_users');
    return saved ? JSON.parse(saved) : [
      { id: 'admin-root', name: 'Admin Hệ Thống', phone: 'admin', password: '123', balance: 0, avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=admin', isAdmin: true }
    ];
  });

  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => {
    const saved = localStorage.getItem('momo_current_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const saved = localStorage.getItem('momo_txs');
    return saved ? JSON.parse(saved) : [];
  });

  // Sync state between tabs/windows and storage
  useEffect(() => {
    localStorage.setItem('momo_users', JSON.stringify(users));
    localStorage.setItem('momo_txs', JSON.stringify(transactions));
    if (currentUser) {
      localStorage.setItem('momo_current_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('momo_current_user');
    }
  }, [users, transactions, currentUser]);

  // Listen for storage changes to handle real-time sync across tabs
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'momo_users') setUsers(JSON.parse(e.newValue || '[]'));
      if (e.key === 'momo_txs') setTransactions(JSON.parse(e.newValue || '[]'));
      if (e.key === 'momo_current_user') {
        const updated = JSON.parse(e.newValue || 'null');
        if (updated && currentUser && updated.id === currentUser.id) {
          setCurrentUser(updated);
        }
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [currentUser]);

  const register = (name: string, phone: string, password: string) => {
    if (users.find(u => u.phone === phone)) {
      return { success: false, message: 'Số điện thoại này đã được đăng ký!' };
    }
    const newUser: UserProfile = {
      id: Math.random().toString(36).substr(2, 9),
      name,
      phone,
      password,
      balance: 0,
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${phone}`,
    };
    setUsers(prev => [...prev, newUser]);
    setCurrentUser(newUser);
    return { success: true, message: 'Đăng ký thành công!' };
  };

  const login = (phone: string, password: string) => {
    const user = users.find(u => u.phone === phone && u.password === password);
    if (user) {
      setCurrentUser(user);
      return { success: true, message: 'Đăng nhập thành công!' };
    }
    return { success: false, message: 'Số điện thoại hoặc mật khẩu không chính xác!' };
  };

  const logout = () => setCurrentUser(null);

  const linkBank = (bank: BankAccount) => {
    if (!currentUser) return;
    const updatedUser = { ...currentUser, bankAccount: bank };
    setCurrentUser(updatedUser);
    setUsers(prev => prev.map(u => u.id === currentUser.id ? updatedUser : u));
  };

  const requestTransaction = (type: TransactionType, amount: number, desc?: string) => {
    if (!currentUser) return;
    const now = new Date();
    
    // TRỪ TIỀN NGAY LẬP TỨC NẾU LÀ RÚT TIỀN
    if (type === TransactionType.WITHDRAW) {
      const updatedUser = { ...currentUser, balance: currentUser.balance - amount };
      setCurrentUser(updatedUser);
      setUsers(prev => prev.map(u => u.id === currentUser.id ? updatedUser : u));
    }

    const newTx: Transaction = {
      id: 'TX' + Math.random().toString(36).substr(2, 6).toUpperCase(),
      userId: currentUser.id,
      type,
      title: type === TransactionType.TOPUP ? 'Nạp tiền vào ví' : 'Rút tiền về ngân hàng',
      amount: type === TransactionType.WITHDRAW ? -amount : amount,
      status: TransactionStatus.PENDING,
      date: now.toLocaleDateString('vi-VN'),
      time: now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
      description: desc
    };
    setTransactions(prev => [newTx, ...prev]);
  };

  const adminApprove = (txId: string) => {
    const tx = transactions.find(t => t.id === txId);
    if (!tx || tx.status !== TransactionStatus.PENDING) return;

    setTransactions(prev => prev.map(t => {
      if (t.id === txId) {
        // NẾU LÀ NẠP TIỀN -> CỘNG TIỀN KHI DUYỆT
        if (t.type === TransactionType.TOPUP) {
          const targetUser = users.find(u => u.id === t.userId);
          if (targetUser) {
            const updatedUser = { ...targetUser, balance: targetUser.balance + t.amount };
            setUsers(prevUsers => prevUsers.map(u => u.id === targetUser.id ? updatedUser : u));
            if (currentUser?.id === targetUser.id) setCurrentUser(updatedUser);
          }
        }
        // NẾU LÀ RÚT TIỀN -> KHÔNG CẦN CỘNG/TRỪ VÌ ĐÃ TRỪ LÚC REQUEST
        return { ...t, status: TransactionStatus.COMPLETED };
      }
      return t;
    }));
  };

  const adminReject = (txId: string, reason: string) => {
    const tx = transactions.find(t => t.id === txId);
    if (!tx || tx.status !== TransactionStatus.PENDING) return;

    setTransactions(prev => prev.map(t => {
      if (t.id === txId) {
        // NẾU LÀ LỆNH RÚT BỊ TỪ CHỐI -> HOÀN LẠI TIỀN VÀO VÍ KHÁCH
        if (t.type === TransactionType.WITHDRAW) {
          const targetUser = users.find(u => u.id === t.userId);
          if (targetUser) {
            const refundAmount = Math.abs(t.amount);
            const updatedUser = { ...targetUser, balance: targetUser.balance + refundAmount };
            setUsers(prevUsers => prevUsers.map(u => u.id === targetUser.id ? updatedUser : u));
            if (currentUser?.id === targetUser.id) setCurrentUser(updatedUser);
          }
        }
        return { ...t, status: TransactionStatus.REJECTED, description: reason };
      }
      return t;
    }));
  };

  const updateUserBalance = (userId: string, newBalance: number) => {
    setUsers(prevUsers => prevUsers.map(u => {
      if (u.id === userId) {
        const updated = { ...u, balance: newBalance };
        if (currentUser?.id === userId) setCurrentUser(updated);
        return updated;
      }
      return u;
    }));
  };

  const adminUpdateUser = (userId: string, updates: Partial<UserProfile>) => {
    setUsers(prevUsers => prevUsers.map(u => {
      if (u.id === userId) {
        const updated = { ...u, ...updates };
        if (currentUser?.id === userId) setCurrentUser(updated);
        return updated;
      }
      return u;
    }));
  };

  const updateProfile = (updates: Partial<UserProfile>) => {
    if (!currentUser) return { success: false, message: "Không tìm thấy phiên đăng nhập" };
    if (updates.phone && updates.phone !== currentUser.phone) {
      if (users.find(u => u.phone === updates.phone)) {
        return { success: false, message: "Số điện thoại đã tồn tại trên hệ thống" };
      }
    }
    const updatedUser = { ...currentUser, ...updates };
    setUsers(prev => prev.map(u => u.id === currentUser.id ? updatedUser : u));
    setCurrentUser(updatedUser);
    return { success: true, message: "Cập nhật thành công" };
  };

  const deleteUser = (userId: string) => {
    if (userId === 'admin-root') return alert("Không thể xóa Admin gốc!");
    setUsers(prev => prev.filter(u => u.id !== userId));
    setTransactions(prev => prev.filter(t => t.userId !== userId));
  };

  const transfer = (amount: number, recipientPhone: string) => {
    if (!currentUser) return { success: false, message: "Vui lòng đăng nhập" };
    if (currentUser.balance < amount) return { success: false, message: "Số dư không đủ" };
    
    const recipient = users.find(u => u.phone === recipientPhone);
    if (!recipient) return { success: false, message: "Người nhận không tồn tại" };
    if (recipient.id === currentUser.id) return { success: false, message: "Không thể tự chuyển cho chính mình" };

    const now = new Date();
    const commonId = Math.random().toString(36).substr(2, 6).toUpperCase();
    
    const updatedSender = { ...currentUser, balance: currentUser.balance - amount };
    const updatedRecipient = { ...recipient, balance: recipient.balance + amount };

    setUsers(prev => prev.map(u => {
      if (u.id === currentUser.id) return updatedSender;
      if (u.id === recipient.id) return updatedRecipient;
      return u;
    }));

    const senderTx: Transaction = {
      id: 'TR-OUT-' + commonId,
      userId: currentUser.id,
      type: TransactionType.TRANSFER,
      title: `Chuyển tiền cho ${recipient.name}`,
      amount: -amount,
      status: TransactionStatus.COMPLETED,
      date: now.toLocaleDateString('vi-VN'),
      time: now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
    };

    const receiverTx: Transaction = {
      id: 'TR-IN-' + commonId,
      userId: recipient.id,
      type: TransactionType.TRANSFER,
      title: `Nhận tiền từ ${currentUser.name}`,
      amount: amount,
      status: TransactionStatus.COMPLETED,
      date: now.toLocaleDateString('vi-VN'),
      time: now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
    };

    setTransactions(prev => [senderTx, receiverTx, ...prev]);
    setCurrentUser(updatedSender);
    
    return { success: true, message: "Chuyển tiền thành công", recipientName: recipient.name };
  };

  return (
    <AppContext.Provider value={{ 
      currentUser, users, transactions, 
      register, login, logout, linkBank, 
      requestTransaction, adminApprove, adminReject, transfer, updateUserBalance, adminUpdateUser, updateProfile, deleteUser
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
};
