import { User } from '../types';
import { storage } from './storage';

// Simple session management
let currentUser: User | null = null;
const listeners = new Set<(user: User | null) => void>();

export const auth = {
  async signUp(email: string, password: string) {
    try {
      const user: User = {
        id: crypto.randomUUID(),
        email
      };
      
      await storage.saveUser(user);
      currentUser = user;
      notifyListeners(user);
      return { user };
    } catch (error) {
      console.error('Error in signUp:', error);
      throw error;
    }
  },

  async signIn(email: string, password: string) {
    try {
      const user: User = {
        id: crypto.randomUUID(),
        email
      };
      
      await storage.saveUser(user);
      currentUser = user;
      notifyListeners(user);
      return { user };
    } catch (error) {
      console.error('Error in signIn:', error);
      throw error;
    }
  },

  async updatePreferredName(preferredName: string) {
    if (!currentUser) {
      throw new Error('No authenticated user');
    }

    try {
      const user: User = {
        ...currentUser,
        preferredName
      };
      
      await storage.saveUser(user);
      currentUser = user;
      notifyListeners(user);
      return { user };
    } catch (error) {
      console.error('Error in updatePreferredName:', error);
      throw error;
    }
  },

  async getSession() {
    return { user: currentUser };
  },

  onAuthStateChange(callback: (user: User | null) => void) {
    listeners.add(callback);
    callback(currentUser);
    
    return () => {
      listeners.delete(callback);
    };
  },

  async signOut() {
    try {
      currentUser = null;
      notifyListeners(null);
    } catch (error) {
      console.error('Error in signOut:', error);
      throw error;
    }
  }
};

function notifyListeners(user: User | null) {
  listeners.forEach(listener => listener(user));
}