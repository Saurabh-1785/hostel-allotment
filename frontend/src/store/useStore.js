import { create } from 'zustand';

export const useStore = create((set) => ({
  user: null,
  token: localStorage.getItem('token') || null,
  queueState: null,
  rooms: [],
  invites: [],
  setAuth: (user, token) => {
    localStorage.setItem('token', token);
    set({ user, token });
  },
  logout: () => {
    localStorage.removeItem('token');
    set({ user: null, token: null });
  },
  setQueueState: (queueState) => set({ queueState }),
  updateRoomMap: (rooms) => set({ rooms }),
  addInvite: (invite) => set((state) => ({ invites: [...state.invites, invite] }))
}));
